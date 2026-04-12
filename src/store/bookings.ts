import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../api/supabase';
import type { Pass, Gym } from '../types/database';

const BOOKINGS_KEY = '@gymflex_bookings';
const PROFILE_KEY = '@gymflex_user_cache';

export interface LocalBooking {
  id: string;
  gymId: string;
  gymName: string;
  gymAddress: string;
  passId: string;
  passName: string;
  passType: string;
  amount: number;
  qrToken: string;
  status: 'paid' | 'used' | 'expired';
  bookedAt: string;
  expiresAt: string;
}

interface BookingsState {
  bookings: LocalBooking[];
  isLoading: boolean;

  loadBookings: () => Promise<void>;
  createBooking: (gym: Gym, pass: Pass) => Promise<LocalBooking>;
  saveVerifiedBooking: (data: {
    id: string;
    gym: Gym;
    pass: Pass;
    qrToken: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    expiresAt: string;
    bookedAt: string;
  }) => Promise<LocalBooking>;
  getBookingById: (id: string) => LocalBooking | undefined;
  removeBooking: (id: string) => Promise<void>;
}

function generateQrToken(bookingId: string, gymId: string, expiresAt: string): string {
  const payload = JSON.stringify({ bookingId, gymId, expiresAt, v: 1 });
  return btoa(payload);
}

export const useBookingsStore = create<BookingsState>((set, get) => ({
  bookings: [],
  isLoading: false,

  loadBookings: async () => {
    try {
      const raw = await AsyncStorage.getItem(BOOKINGS_KEY);
      if (raw) {
        const all: LocalBooking[] = JSON.parse(raw);
        const now = new Date();
        const updated = all.map((b) =>
          b.status === 'paid' && new Date(b.expiresAt) < now
            ? { ...b, status: 'expired' as const }
            : b
        );
        set({ bookings: updated });

        // Sync expired statuses to Supabase so partner dashboard stays consistent
        const newlyExpired = updated.filter(
          (b, i) => b.status === 'expired' && all[i].status === 'paid'
        );
        if (newlyExpired.length > 0) {
          supabase
            .from('gym_bookings')
            .update({ status: 'expired' })
            .in('id', newlyExpired.map((b) => b.id))
            .then(({ error }) => {
              if (error) console.warn('[bookings] Supabase expiry sync failed:', error.message);
            });
        }
      }
    } catch {}
  },

  createBooking: async (gym: Gym, pass: Pass) => {
    const id = `booking-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const bookedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + pass.validity_hours * 60 * 60 * 1000).toISOString();
    const qrToken = generateQrToken(id, gym.id, expiresAt);

    // Get current user info for the booking record
    let userName = 'Guest';
    let userPhone = '';
    try {
      const userRaw = await AsyncStorage.getItem(PROFILE_KEY);
      if (userRaw) {
        const user = JSON.parse(userRaw);
        userName = user.name ?? 'Guest';
        userPhone = user.phone ?? '';
      }
    } catch {}

    const booking: LocalBooking = {
      id,
      gymId: gym.id,
      gymName: gym.name,
      gymAddress: gym.address,
      passId: pass.id,
      passName: pass.name ?? pass.type,
      passType: pass.type,
      amount: pass.price,
      qrToken,
      status: 'paid',
      bookedAt,
      expiresAt,
    };

    // Save locally first (always works, even offline)
    const current = get().bookings;
    const updated = [booking, ...current];
    await AsyncStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
    set({ bookings: updated });

    // Write to Supabase (non-blocking — don't fail the booking if this errors)
    supabase
      .from('gym_bookings')
      .insert({
        id,
        gym_id: gym.id,
        user_name: userName,
        user_phone: userPhone,
        pass_name: pass.name ?? pass.type,
        pass_type: pass.type,
        amount: pass.price,
        qr_token: qrToken,
        status: 'paid',
        booked_at: bookedAt,
        expires_at: expiresAt,
      })
      .then(({ error }) => {
        if (error) {
          console.warn('[bookings] Supabase write failed:', error.message);
        } else {
          console.log('[bookings] Booking synced to Supabase:', id);
        }
      });

    return booking;
  },

  saveVerifiedBooking: async ({ id, gym, pass, qrToken, expiresAt, bookedAt }) => {
    const booking: LocalBooking = {
      id,
      gymId: gym.id,
      gymName: gym.name,
      gymAddress: gym.address,
      passId: pass.id,
      passName: pass.name ?? pass.type,
      passType: pass.type,
      amount: pass.price,
      qrToken,
      status: 'paid',
      bookedAt,
      expiresAt,
    };
    const current = get().bookings;
    const updated = [booking, ...current];
    await AsyncStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
    set({ bookings: updated });
    return booking;
  },

  getBookingById: (id: string) => {
    return get().bookings.find((b) => b.id === id);
  },

  removeBooking: async (id: string) => {
    const updated = get().bookings.filter((b) => b.id !== id);
    await AsyncStorage.setItem(BOOKINGS_KEY, JSON.stringify(updated));
    set({ bookings: updated });

    // Also delete from Supabase if it exists there
    supabase
      .from('gym_bookings')
      .delete()
      .eq('id', id)
      .then(({ error }) => {
        if (error) console.warn('[bookings] Supabase delete failed:', error.message);
      });
  },
}));
