import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../api/supabase';
import type { User, UserRole } from '../types/database';

const PROFILE_CACHE_KEY = '@gymflex_user_cache';

interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isInitialized: boolean;

  initialize: () => Promise<void>;
  signInWithOtp: (phone: string) => Promise<{ error: string | null }>;
  verifyOtp: (phone: string, token: string) => Promise<{ error: string | null }>;
  createProfile: (name: string, city: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

/** Returns raw 10-digit number (strips +91 prefix) */
function raw10(phone: string): string {
  return phone.replace(/^\+91/, '').replace(/\D/g, '').slice(-10);
}

/** Resolve role: admin set in DB, partner if phone owns a gym, else user */
async function resolveRole(userId: string, phone: string, dbRole: string): Promise<UserRole> {
  if (dbRole === 'admin') return 'admin';
  try {
    const { data } = await supabase
      .from('gyms')
      .select('id')
      .like('owner_id', `${raw10(phone)}::%`)
      .limit(1);
    if (data && data.length > 0) return 'partner';
  } catch {}
  return 'user';
}

/** Fetch user profile from public.users by auth uid */
async function fetchProfileFromDB(userId: string, phone: string): Promise<User | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();
    if (error || !data) return null;
    const role = await resolveRole(userId, phone, (data as any).role ?? 'user');
    return { ...(data as any), role } as User;
  } catch {
    return null;
  }
}

/** Auto-create profile for partner phones (gym owners don't need profile-setup) */
async function autoCreatePartnerProfile(userId: string, phone: string): Promise<User | null> {
  try {
    const { data: gymData } = await supabase
      .from('gyms')
      .select('id, owner_id')
      .like('owner_id', `${raw10(phone)}::%`)
      .limit(1);
    if (!gymData || gymData.length === 0) return null;

    // Extract owner name from owner_id format "phone::Name"
    const ownerName = gymData[0].owner_id.split('::')[1] || 'Gym Partner';

    const userRecord: User = {
      id: userId,
      phone,
      name: ownerName,
      city: '',
      role: 'partner',
      avatar_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await supabase.from('users').upsert(userRecord, { onConflict: 'id' });
    return userRecord;
  } catch {
    return null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  isLoading: false,
  isInitialized: false,

  initialize: async () => {
    // Listen for auth state changes (token refresh, sign-out, etc.)
    supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === 'TOKEN_REFRESHED' && newSession) {
        set({ session: newSession });
      } else if (event === 'SIGNED_OUT') {
        await AsyncStorage.removeItem(PROFILE_CACHE_KEY);
        set({ session: null, user: null });
      }
    });

    try {
      const { data: { session }, error } = await supabase.auth.getSession();

      // Handle stale/invalid refresh token — clear session and let user re-login
      if (error) {
        console.warn('[auth.initialize] Session error, clearing:', error.message);
        await supabase.auth.signOut();
        await AsyncStorage.removeItem(PROFILE_CACHE_KEY);
        set({ session: null, user: null, isInitialized: true });
        return;
      }

      if (session) {
        set({ session });
        const phone = session.user.phone ?? '';

        // Fast path: load from local cache
        const cached = await AsyncStorage.getItem(PROFILE_CACHE_KEY);
        if (cached) {
          const cachedUser: User = JSON.parse(cached);
          set({ user: cachedUser, isInitialized: true });

          // Refresh role in background
          resolveRole(session.user.id, phone, cachedUser.role).then(async (freshRole) => {
            if (freshRole !== cachedUser.role) {
              const updated = { ...cachedUser, role: freshRole };
              set({ user: updated });
              await AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(updated));
            }
          });
          return;
        }

        // No cache — fetch from DB
        const profile = await fetchProfileFromDB(session.user.id, phone);
        if (profile) {
          await AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
          set({ user: profile });
        }
        // If no profile in DB either, user stays null → routes to profile-setup
      }
    } catch (e) {
      console.warn('[auth.initialize]', e);
    } finally {
      set({ isInitialized: true });
    }
  },

  signInWithOtp: async (phone: string) => {
    set({ isLoading: true });
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone });
      set({ isLoading: false });
      if (error) return { error: error.message };
      return { error: null };
    } catch (e: any) {
      set({ isLoading: false });
      return { error: e.message ?? 'Failed to send OTP' };
    }
  },

  verifyOtp: async (phone: string, token: string) => {
    set({ isLoading: true });

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: 'sms',
      });

      if (error) {
        set({ isLoading: false });
        return { error: error.message };
      }

      const session = data.session!;
      const userId = data.user!.id;
      set({ session });

      // Check if returning user (profile already in DB)
      const profile = await fetchProfileFromDB(userId, phone);
      if (profile) {
        await AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
        set({ user: profile, isLoading: false });
        return { error: null };
      }

      // Check if partner phone — auto-create profile so they skip profile-setup
      const partnerProfile = await autoCreatePartnerProfile(userId, phone);
      if (partnerProfile) {
        await AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(partnerProfile));
        set({ user: partnerProfile, isLoading: false });
        return { error: null };
      }

      // New user — user stays null, index.tsx routes to profile-setup
      set({ isLoading: false });
      return { error: null };
    } catch (e: any) {
      set({ isLoading: false });
      return { error: e.message ?? 'Verification failed' };
    }
  },

  createProfile: async (name: string, city: string) => {
    const { session } = get();
    if (!session) return { error: 'Not authenticated' };

    set({ isLoading: true });

    const phone = session.user.phone || '';
    const userId = session.user.id;
    const role = await resolveRole(userId, phone, 'user');

    const userRecord: User = {
      id: userId,
      phone,
      name,
      city,
      role,
      avatar_url: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      const { error } = await supabase
        .from('users')
        .upsert(userRecord, { onConflict: 'id' });
      if (error) console.warn('[auth.createProfile] upsert error:', error.message);
    } catch (e: any) {
      console.warn('[auth.createProfile] exception:', e.message);
    }

    await AsyncStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(userRecord));
    set({ user: userRecord, isLoading: false });
    return { error: null };
  },

  signOut: async () => {
    await supabase.auth.signOut();
    await AsyncStorage.removeItem(PROFILE_CACHE_KEY);
    set({ session: null, user: null });
  },
}));
