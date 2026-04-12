import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../api/supabase';

const PARTNER_KEY = '@gymflex_partner';

export interface GymProfile {
  gymId: string;    // Supabase gyms.id (uuid)
  gymName: string;
  address: string;
  city: string;
  amenities: string[];
  capacity: number;
  openTime: string;
  closeTime: string;
  ownerName: string;
  phone: string;
  bankAccount: string;
  upiId: string;
}

export interface PartnerBooking {
  id: string;
  userName: string;
  userPhone: string;
  passType: string;
  passName: string;
  passPrice: number;
  status: 'active' | 'used' | 'expired';
  bookedAt: string;
  usedAt: string | null;
  qrToken: string;
}

export interface DailyRevenue {
  label: string;
  amount: number;
}

export interface PartnerState {
  isOnboarded: boolean;
  isInitialized: boolean;
  gymProfile: GymProfile | null;
  bookings: PartnerBooking[];
  weeklyRevenue: DailyRevenue[];
  todayRevenue: number;
  weekRevenue: number;
  monthRevenue: number;
  pendingPayout: number;
  activeSlots: number;
  totalSlots: number;
  lastScanned: { success: boolean; message: string; userName?: string } | null;

  initialize: () => Promise<void>;
  fetchBookings: () => Promise<void>;
  subscribeToBookings: () => void;
  completeOnboarding: (profile: GymProfile) => Promise<void>;
  scanQR: (token: string) => Promise<void>;
  clearScanResult: () => void;
  resetPartner: () => Promise<void>;
}

const MOCK_WEEKLY: DailyRevenue[] = [
  { label: 'Mon', amount: 2100 },
  { label: 'Tue', amount: 1400 },
  { label: 'Wed', amount: 875 },
  { label: 'Thu', amount: 1925 },
  { label: 'Fri', amount: 2450 },
  { label: 'Sat', amount: 3150 },
  { label: 'Sun', amount: 2625 },
];

function dbRowToPartnerBooking(r: Record<string, unknown>): PartnerBooking {
  const dbStatus = String(r.status ?? 'paid');
  // Check expires_at to derive true status — DB status may not reflect expiration
  const expiresAt = r.expires_at ? new Date(String(r.expires_at)) : null;
  const isExpired = expiresAt ? expiresAt < new Date() : false;

  const status: PartnerBooking['status'] =
    dbStatus === 'used' ? 'used' :
    dbStatus === 'expired' || (dbStatus === 'paid' && isExpired) ? 'expired' : 'active';

  return {
    id: String(r.id),
    userName: String(r.user_name ?? 'Guest'),
    userPhone: String(r.user_phone ?? ''),
    passName: String(r.pass_name ?? ''),
    passType: String(r.pass_type ?? ''),
    passPrice: Number(r.amount ?? 0),
    status,
    bookedAt: String(r.booked_at ?? ''),
    usedAt: r.used_at ? String(r.used_at) : null,
    qrToken: String(r.qr_token ?? ''),
  };
}

export const usePartnerStore = create<PartnerState>((set, get) => ({
  isOnboarded: false,
  isInitialized: false,
  gymProfile: null,
  bookings: [],
  weeklyRevenue: MOCK_WEEKLY,
  todayRevenue: 0,
  weekRevenue: 0,
  monthRevenue: 0,
  pendingPayout: 0,
  activeSlots: 8,
  totalSlots: 12,
  lastScanned: null,

  initialize: async () => {
    // Check the gyms table in Supabase for a gym owned by this user's phone
    try {
      const userRaw = await AsyncStorage.getItem('@gymflex_user_cache');
      if (userRaw) {
        const user = JSON.parse(userRaw);
        // Strip +91 prefix — gyms table stores raw 10-digit numbers
        const rawPhone = (user.phone ?? '').replace(/^\+91/, '').replace(/\D/g, '').slice(-10);

        const { data, error } = await supabase
          .from('gyms')
          .select('*')
          .like('owner_id', `${rawPhone}::%`)
          .limit(1);

        if (!error && data && data.length > 0) {
          const r = data[0] as Record<string, unknown>;
          const ownerRaw = String(r.owner_id ?? '');
          const [ownerPhone = '', ownerName = ''] = ownerRaw.split('::');

          const profile: GymProfile = {
            gymId: String(r.id ?? ''),
            gymName: String(r.name ?? ''),
            address: String(r.address ?? ''),
            city: '',
            amenities: Array.isArray(r.amenities) ? r.amenities as string[] : [],
            capacity: Number(r.capacity ?? 50),
            openTime: '06:00',
            closeTime: '22:00',
            ownerName,
            phone: ownerPhone,
            bankAccount: '••••••••1234',
            upiId: 'gym@upi',
          };
          set({ gymProfile: profile, isOnboarded: true });
        }
      }
    } catch (e) {
      console.warn('[partner.initialize] Error:', e);
    }

    // Legacy: also check local self-onboarded profile
    try {
      if (!get().isOnboarded) {
        const raw = await AsyncStorage.getItem(PARTNER_KEY);
        if (raw) {
          const profile = JSON.parse(raw);
          if (!profile.gymId) profile.gymId = '';
          set({ gymProfile: profile, isOnboarded: true });
        }
      }
    } catch { /* ignore */ }

    set({ isInitialized: true });

    // Fetch real bookings from Supabase, then subscribe for live updates
    await get().fetchBookings();
    get().subscribeToBookings();
  },

  fetchBookings: async () => {
    const { gymProfile } = get();
    if (!gymProfile?.gymId) return;

    try {
      const { data, error } = await supabase
        .from('gym_bookings')
        .select('*')
        .eq('gym_id', gymProfile.gymId)
        .order('booked_at', { ascending: false });

      if (error) {
        console.warn('[partner.fetchBookings] Supabase error:', error.message);
        return;
      }

      if (data && data.length > 0) {
        const bookings = (data as Record<string, unknown>[]).map(dbRowToPartnerBooking);

        // Compute revenue from real bookings
        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const weekStart = new Date(todayStart);
        weekStart.setDate(weekStart.getDate() - 7);
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

        const todayRevenue = bookings
          .filter((b) => new Date(b.bookedAt) >= todayStart)
          .reduce((sum, b) => sum + b.passPrice, 0);
        const weekRevenue = bookings
          .filter((b) => new Date(b.bookedAt) >= weekStart)
          .reduce((sum, b) => sum + b.passPrice, 0);
        const monthRevenue = bookings
          .filter((b) => new Date(b.bookedAt) >= monthStart)
          .reduce((sum, b) => sum + b.passPrice, 0);

        set({
          bookings,
          todayRevenue,
          weekRevenue,
          monthRevenue,
          pendingPayout: Math.round(monthRevenue * 0.75),
        });
      }
    } catch (e) {
      console.warn('[partner.fetchBookings] Error:', e);
    }
  },

  subscribeToBookings: () => {
    const { gymProfile } = get();
    if (!gymProfile?.gymId) return;

    supabase
      .channel(`partner-bookings-${gymProfile.gymId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'gym_bookings',
          filter: `gym_id=eq.${gymProfile.gymId}`,
        },
        () => {
          // Re-fetch all bookings to get consistent state + recalculated revenue
          get().fetchBookings();
        },
      )
      .subscribe();
  },

  completeOnboarding: async (profile: GymProfile) => {
    await AsyncStorage.setItem(PARTNER_KEY, JSON.stringify(profile));
    set({ gymProfile: profile, isOnboarded: true });
  },

  scanQR: async (token: string) => {
    const { gymProfile } = get();

    if (!gymProfile?.gymId) {
      set({ lastScanned: { success: false, message: 'Gym profile not loaded' } });
      return;
    }

    // ── v2 HMAC tokens + v1 legacy: delegate everything to the Edge Function ─
    // The edge function verifies HMAC (v2), checks ownership, expiry, and marks used.
    try {
      const { data: result, error } = await supabase.functions.invoke('validate-qr', {
        body: { token, gymId: gymProfile.gymId },
      });

      if (error) {
        console.warn('[partner.scanQR] edge function error:', error.message);
        set({ lastScanned: { success: false, message: 'Scan failed — try again' } });
        return;
      }

      if (result.success) {
        // Update local booking state if we have it cached
        try {
          const decoded = JSON.parse(atob(token));
          const bookingId = decoded.bookingId;
          const usedAt = new Date().toISOString();
          const booking = get().bookings.find((b) => b.id === bookingId);
          set((state) => ({
            bookings: state.bookings.map((b) =>
              b.id === bookingId ? { ...b, status: 'used', usedAt } : b
            ),
            todayRevenue: state.todayRevenue + (booking?.passPrice ?? 0),
          }));
        } catch {}

        set({ lastScanned: { success: true, message: result.message ?? 'Entry granted!', userName: result.userName } });
      } else {
        set({ lastScanned: { success: false, message: result.error ?? 'Access denied', userName: result.userName } });
      }
    } catch {
      set({ lastScanned: { success: false, message: 'Invalid QR code' } });
    }
  },

  clearScanResult: () => set({ lastScanned: null }),

  resetPartner: async () => {
    await AsyncStorage.removeItem(PARTNER_KEY);
    set({ isOnboarded: false, gymProfile: null, bookings: [] });
  },
}));
