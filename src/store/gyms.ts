import { create } from 'zustand';
import { supabase } from '../api/supabase';
import type { Gym } from '../types/database';

interface GymsState {
  gyms: Gym[];
  selectedGym: Gym | null;
  isLoading: boolean;
  error: string | null;
  selectedCity: string | null;
  userLat: number | null;
  userLng: number | null;

  fetchGyms: () => Promise<void>;
  fetchGymsByLocation: (lat: number, lng: number, radiusKm?: number) => Promise<void>;
  setSelectedCity: (city: string | null) => void;
  setUserLocation: (lat: number, lng: number) => void;
  getGymById: (id: string) => Gym | undefined;
  setSelectedGym: (gym: Gym | null) => void;
  clearError: () => void;
}

export const useGymsStore = create<GymsState>((set, get) => ({
  gyms: [],
  selectedGym: null,
  isLoading: false,
  error: null,
  selectedCity: null,
  userLat: null,
  userLng: null,

  fetchGyms: async () => {
    set({ isLoading: true, error: null });
    try {
      const { selectedCity, userLat, userLng } = get();

      // If we have user location, use distance-based query
      if (userLat && userLng) {
        await get().fetchGymsByLocation(userLat, userLng);
        return;
      }

      // Fallback: simple query with optional city filter
      let query = supabase
        .from('gyms')
        .select('*')
        .eq('status', 'active')
        .order('rating', { ascending: false });

      if (selectedCity) {
        query = query.eq('city', selectedCity);
      }

      const { data, error } = await query;

      if (error) {
        console.warn('[fetchGyms] Supabase error:', error.message);
        set({ isLoading: false, error: 'Could not load gyms. Please try again.' });
        return;
      }

      set({ gyms: data ?? [], isLoading: false, error: null });
    } catch (e) {
      console.warn('[fetchGyms] Network error:', e);
      set({ isLoading: false, error: 'Network error. Check your connection.' });
    }
  },

  fetchGymsByLocation: async (lat: number, lng: number, radiusKm = 50) => {
    set({ isLoading: true, error: null, userLat: lat, userLng: lng });
    try {
      const { selectedCity } = get();

      const { data, error } = await supabase
        .rpc('gyms_within_radius', {
          user_lat: lat,
          user_lng: lng,
          radius_km: radiusKm,
        });

      if (error) {
        console.warn('[fetchGymsByLocation] RPC error, falling back:', error.message);
        // Fallback to simple query if PostGIS isn't available yet
        set({ userLat: null, userLng: null });
        await get().fetchGyms();
        return;
      }

      let gyms = (data ?? []) as Gym[];

      // Apply city filter if selected
      if (selectedCity) {
        gyms = gyms.filter((g) => g.city === selectedCity);
      }

      // If location query returns nothing (user too far, or gyms missing coords),
      // fall back to showing all active gyms so users always see what's available.
      if (gyms.length === 0) {
        let q = supabase
          .from('gyms')
          .select('*')
          .eq('status', 'active')
          .order('rating', { ascending: false });
        if (selectedCity) q = q.eq('city', selectedCity);
        const { data: allGyms } = await q;
        gyms = (allGyms ?? []) as Gym[];
      }

      set({ gyms, isLoading: false, error: null });
    } catch (e) {
      console.warn('[fetchGymsByLocation] Error:', e);
      set({ isLoading: false, error: 'Could not load nearby gyms.' });
    }
  },

  setSelectedCity: (city: string | null) => {
    set({ selectedCity: city });
    get().fetchGyms();
  },

  setUserLocation: (lat: number, lng: number) => {
    set({ userLat: lat, userLng: lng });
  },

  getGymById: (id: string) => {
    return get().gyms.find((g) => g.id === id);
  },

  setSelectedGym: (gym) => set({ selectedGym: gym }),

  clearError: () => set({ error: null }),
}));
