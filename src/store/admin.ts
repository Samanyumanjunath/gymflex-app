import { create } from 'zustand';
import { supabase, uploadGymPhoto } from '../api/supabase';

export interface AdminGym {
  id: string;
  name: string;
  address: string;
  city: string;
  amenities: string[];
  capacity: number;
  openTime: string;
  closeTime: string;
  ownerName: string;
  ownerPhone: string;
  contactPhone: string;
  lat: number;
  lng: number;
  photos: string[];
  createdAt: string;
}

interface AdminState {
  gyms: AdminGym[];
  isInitialized: boolean;

  initialize: () => Promise<void>;
  onboardGym: (gym: Omit<AdminGym, 'id' | 'createdAt'>, localPhotoUris: string[]) => Promise<{ error: string | null }>;
  removeGym: (id: string) => Promise<void>;
  getGymByOwnerPhone: (phone: string) => AdminGym | undefined;
}

/** Convert a Supabase gyms row to AdminGym */
function rowToAdminGym(r: Record<string, unknown>): AdminGym {
  const amenities = Array.isArray(r.amenities) ? r.amenities as string[] : [];
  // owner_id stores "phone::ownerName" so we can recover both
  const ownerRaw = String(r.owner_id ?? '');
  const [ownerPhone = '', ownerName = ''] = ownerRaw.split('::');
  const photos = Array.isArray(r.photos) ? r.photos as string[] : [];

  return {
    id: String(r.id),
    name: String(r.name ?? ''),
    address: String(r.address ?? ''),
    city: String(r.city ?? ''),
    amenities,
    capacity: Number(r.capacity ?? 50),
    openTime: r.open_time ? String(r.open_time) : '06:00',
    closeTime: r.close_time ? String(r.close_time) : '22:00',
    ownerName,
    ownerPhone,
    contactPhone: String(r.contact_phone ?? ownerPhone),
    lat: Number(r.lat ?? 0),
    lng: Number(r.lng ?? 0),
    photos,
    createdAt: String(r.created_at ?? ''),
  };
}

export const useAdminStore = create<AdminState>((set, get) => ({
  gyms: [],
  isInitialized: false,

  initialize: async () => {
    try {
      // Fetch all gyms that have an owner_id containing '::' (admin-onboarded)
      const { data, error } = await supabase
        .from('gyms')
        .select('*')
        .like('owner_id', '%::%')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn('[admin.initialize] Supabase error:', error.message);
        set({ isInitialized: true });
        return;
      }

      const gyms = (data ?? []).map(rowToAdminGym);
      set({ gyms, isInitialized: true });
    } catch (e) {
      console.warn('[admin.initialize] Error:', e);
      set({ isInitialized: true });
    }
  },

  onboardGym: async (gym, localPhotoUris) => {
    try {
      console.log('[admin.onboardGym] Inserting gym:', gym.name, 'owner:', gym.ownerPhone);

      // Step 1: Insert the gym row first to get the ID
      const payload = {
        owner_id: `${gym.ownerPhone}::${gym.ownerName}`,
        name: gym.name,
        address: gym.address,
        city: gym.city,
        lat: gym.lat || 0,
        lng: gym.lng || 0,
        amenities: gym.amenities,
        capacity: gym.capacity,
        contact_phone: gym.contactPhone || gym.ownerPhone,
        open_time: gym.openTime || '06:00',
        close_time: gym.closeTime || '22:00',
        status: 'active',
        rating: 0,
        photos: [] as string[],
      };

      const { data, error } = await supabase
        .from('gyms')
        .insert(payload)
        .select()
        .single();

      if (error) {
        console.error('[admin.onboardGym] Supabase error:', error.message);
        return { error: error.message };
      }
      if (!data) return { error: 'Insert succeeded but no data returned' };

      const gymId = String(data.id);

      // Step 2: Upload photos to Supabase Storage (non-blocking failures)
      let photoUrls: string[] = [];
      if (localPhotoUris.length > 0) {
        console.log('[admin.onboardGym] Uploading', localPhotoUris.length, 'photo(s)…');
        const uploads = await Promise.all(
          localPhotoUris.map((uri, i) => uploadGymPhoto(uri, gymId, i))
        );
        photoUrls = uploads.filter((u): u is string => u !== null);
        console.log('[admin.onboardGym] Upload results:', photoUrls.length, '/', localPhotoUris.length, 'succeeded');
        console.log('[admin.onboardGym] Photo URLs:', photoUrls);

        if (photoUrls.length > 0) {
          const { error: updateError } = await supabase
            .from('gyms')
            .update({ photos: photoUrls })
            .eq('id', gymId);
          if (updateError) {
            console.error('[admin.onboardGym] Failed to save photo URLs to DB:', updateError.message);
          } else {
            console.log('[admin.onboardGym] Photo URLs saved to DB successfully');
          }
        }
      }

      const newGym: AdminGym = {
        id: gymId,
        name: gym.name,
        address: gym.address,
        city: gym.city,
        amenities: gym.amenities,
        capacity: gym.capacity,
        openTime: gym.openTime,
        closeTime: gym.closeTime,
        ownerName: gym.ownerName,
        ownerPhone: gym.ownerPhone,
        contactPhone: gym.contactPhone || gym.ownerPhone,
        lat: gym.lat || 0,
        lng: gym.lng || 0,
        photos: photoUrls,
        createdAt: String(data.created_at),
      };
      set({ gyms: [newGym, ...get().gyms] });
      return { error: null };
    } catch (e: any) {
      console.error('[admin.onboardGym] Caught exception:', e.message, e);
      return { error: e.message || 'Unknown error' };
    }
  },

  removeGym: async (id) => {
    const { error } = await supabase.from('gyms').delete().eq('id', id);
    if (error) {
      console.error('[admin.removeGym] Supabase error:', error.message);
    }
    set({ gyms: get().gyms.filter((g) => g.id !== id) });
  },

  getGymByOwnerPhone: (phone) => {
    return get().gyms.find((g) => g.ownerPhone === phone);
  },
}));
