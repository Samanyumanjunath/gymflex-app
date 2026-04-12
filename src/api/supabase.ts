import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, Gym, AvailabilitySlot, Pass, Booking, Payout } from '../types/database';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

/** Upload a single gym photo from a local URI. Returns the public URL or null on failure. */
export async function uploadGymPhoto(
  localUri: string,
  gymId: string,
  index: number,
): Promise<string | null> {
  try {
    const path = `${gymId}/${index}_${Date.now()}.jpg`;

    // React Native's fetch natively handles file:// URIs inside FormData —
    // no need for expo-file-system or manual base64 decoding.
    const formData = new FormData();
    formData.append('', {
      uri: localUri,
      name: `${index}.jpg`,
      type: 'image/jpeg',
    } as any);

    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token ?? supabaseAnonKey;

    const res = await fetch(
      `${supabaseUrl}/storage/v1/object/gym-photos/${path}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-upsert': 'true',
        },
        body: formData,
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      console.warn('[uploadGymPhoto] upload error:', res.status, errText);
      return null;
    }

    const { data } = supabase.storage.from('gym-photos').getPublicUrl(path);
    return data.publicUrl;
  } catch (e: any) {
    console.warn('[uploadGymPhoto] exception:', e.message);
    return null;
  }
}

// Typed database helpers
export const db = {
  users: () => supabase.from<'users', User>('users'),
  gyms: () => supabase.from<'gyms', Gym>('gyms'),
  availabilitySlots: () => supabase.from<'availability_slots', AvailabilitySlot>('availability_slots'),
  passes: () => supabase.from<'passes', Pass>('passes'),
  bookings: () => supabase.from<'bookings', Booking>('bookings'),
  payouts: () => supabase.from<'payouts', Payout>('payouts'),
};
