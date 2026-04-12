import { useEffect, useState } from 'react';
import {
  View, StyleSheet, FlatList, TouchableOpacity,
  TextInput, RefreshControl, Text, StatusBar, Image, ActivityIndicator,
} from 'react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth';
import { useGymsStore } from '@/store/gyms';
import { brandColors } from '@/config/theme';
import type { Gym } from '@/types/database';

const CITIES = ['All', 'Bengaluru', 'Chennai', 'Coimbatore', 'Mysore'];

// Muted dark palette for image placeholders
const CARD_BG = [
  '#141823',
  '#0D1B2A',
  '#1A1A2E',
  '#0F1924',
  '#1B1228',
  '#0A1929',
  '#1A1528',
  '#101C28',
];

export default function HomeScreen() {
  const { user } = useAuthStore();
  const { gyms, fetchGyms, fetchGymsByLocation, setSelectedCity, selectedCity, isLoading, error, clearError } = useGymsStore();
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [locationStatus, setLocationStatus] = useState<'pending' | 'granted' | 'denied'>('pending');

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        setLocationStatus('granted');
        try {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          fetchGymsByLocation(loc.coords.latitude, loc.coords.longitude);
          return;
        } catch {}
      }
      setLocationStatus('denied');
      fetchGyms();
    })();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchGyms();
    setRefreshing(false);
  };

  const filtered = gyms.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase()) ||
    g.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={brandColors.background} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>
            {user?.name?.[0]?.toUpperCase() ?? 'U'}
          </Text>
        </View>
        <View style={styles.headerMid}>
          <Text style={styles.greeting}>
            Hey {user?.name?.split(' ')[0] ?? 'there'} 👋
          </Text>
          <Text style={styles.headline}>FIND A GYM NEAR YOU</Text>
        </View>
        <View style={styles.cityBadge}>
          <Ionicons name="location-sharp" size={12} color={brandColors.primary} />
          <Text style={styles.cityText}> {user?.city ?? 'City'}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={17} color={brandColors.onSurface + '55'} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search gyms, studios, activities..."
            placeholderTextColor={brandColors.onSurface + '40'}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* City filter */}
      <View style={styles.cityFilterRow}>
        {CITIES.map((c) => {
          const isActive = c === 'All' ? !selectedCity : selectedCity === c;
          return (
            <TouchableOpacity
              key={c}
              style={[styles.cityChip, isActive && styles.cityChipActive]}
              onPress={() => setSelectedCity(c === 'All' ? null : c)}
            >
              <Text style={[styles.cityChipText, isActive && styles.cityChipTextActive]}>{c}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Error banner */}
      {!!error && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText} numberOfLines={2}>{error}</Text>
          <TouchableOpacity onPress={() => { clearError(); fetchGyms(); }}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Full-screen loading on initial fetch */}
      {isLoading && gyms.length === 0 && (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={brandColors.primary} />
          <Text style={styles.loadingText}>Loading gyms…</Text>
        </View>
      )}

      {/* Gym list */}
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={brandColors.primary}
          />
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.centered}>
              <Text style={styles.emptyIcon}>🏋️</Text>
              <Text style={styles.emptyText}>No gyms in your area yet</Text>
              <Text style={styles.emptySubtext}>We're onboarding gyms — check back soon!</Text>
            </View>
          ) : null
        }
        renderItem={({ item, index }) => <GymCard gym={item} index={index} />}
      />
    </View>
  );
}

function GymCard({ gym, index }: { gym: Gym; index: number }) {
  const bg = CARD_BG[index % CARD_BG.length];
  const initials = gym.name.split(' ').map((w) => w[0]).slice(0, 1).join('').toUpperCase();

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() =>
        router.push({ pathname: '/(consumer)/gym-detail/[id]', params: { id: gym.id } })
      }
      activeOpacity={0.88}
    >
      {/* Photo area */}
      <View style={[styles.photoArea, { backgroundColor: bg }]}>
        {gym.photos[0] ? (
          <Image
            source={{ uri: gym.photos[0] }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
        ) : (
          <Text style={styles.photoIcon}>🏋️</Text>
        )}

        {/* Gradient scrim at bottom */}
        <View style={styles.photoScrim} />

        {/* Top-left logo + rating */}
        <View style={styles.photoTopRow}>
          <View style={styles.gymLogo}>
            <Text style={styles.gymLogoText}>{initials}</Text>
          </View>
          <View style={styles.ratingBadge}>
            <Text style={styles.ratingText}>★ {gym.rating.toFixed(1)}</Text>
          </View>
        </View>
      </View>

      {/* Card body */}
      <View style={styles.cardBody}>
        {/* Name + price row */}
        <View style={styles.titleRow}>
          <Text style={styles.gymName} numberOfLines={1}>{gym.name}</Text>
          <View style={styles.priceBlock}>
            <Text style={styles.fromLabel}>FROM</Text>
            <Text style={styles.fromPrice}>₹175</Text>
          </View>
        </View>

        {/* Address + distance */}
        <View style={styles.addressRow}>
          <Ionicons name="location-sharp" size={12} color={brandColors.onSurface + '60'} />
          <Text style={styles.gymAddress} numberOfLines={1}> {gym.address}</Text>
          {gym.distance_km != null && (
            <View style={styles.distanceBadge}>
              <Text style={styles.distanceText}>
                {gym.distance_km < 1
                  ? `${Math.round(gym.distance_km * 1000)}m`
                  : `${gym.distance_km.toFixed(1)}km`}
              </Text>
            </View>
          )}
        </View>

        {/* Amenity chips */}
        {gym.amenities.length > 0 && (
          <View style={styles.amenityRow}>
            {gym.amenities.slice(0, 3).map((a) => (
              <View key={a} style={styles.amenityChip}>
                <Text style={styles.amenityText}>{a.toUpperCase()}</Text>
              </View>
            ))}
            {gym.amenities.length > 3 && (
              <View style={styles.amenityChip}>
                <Text style={styles.amenityText}>+{gym.amenities.length - 3}</Text>
              </View>
            )}
          </View>
        )}

        {/* Book button */}
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() =>
            router.push({ pathname: '/(consumer)/gym-detail/[id]', params: { id: gym.id } })
          }
          activeOpacity={0.85}
        >
          <Text style={styles.bookBtnText}>Book Pass</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 14,
    gap: 12,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: brandColors.primary + '25',
    borderWidth: 2,
    borderColor: brandColors.primary + '60',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: brandColors.primary, fontSize: 16, fontWeight: '800' },
  headerMid: { flex: 1 },
  greeting: {
    color: brandColors.primary,
    fontSize: 16,
    fontWeight: '800',
  },
  headline: {
    color: brandColors.onSurface + '70',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginTop: 1,
  },
  cityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brandColors.surface,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: brandColors.outline,
  },
  cityText: { color: brandColors.onSurface, fontSize: 12, fontWeight: '600' },

  // City filter
  cityFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 8,
  },
  cityChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: brandColors.surface,
    borderWidth: 1,
    borderColor: brandColors.outline,
  },
  cityChipActive: {
    backgroundColor: brandColors.primary + '20',
    borderColor: brandColors.primary,
  },
  cityChipText: {
    color: brandColors.onSurface,
    fontSize: 12,
    fontWeight: '600',
  },
  cityChipTextActive: {
    color: brandColors.primary,
  },

  // Search
  searchRow: { paddingHorizontal: 20, marginBottom: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: brandColors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    borderWidth: 1,
    borderColor: brandColors.outline,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: brandColors.onSurface,
    fontSize: 14,
    height: '100%',
  },

  // Error / loading
  errorBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: '#3D1515',
    borderColor: '#FF5252',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorBannerText: { color: '#FF5252', fontSize: 13, flex: 1 },
  retryText: { color: brandColors.primary, fontWeight: '700', fontSize: 13, marginLeft: 12 },
  loadingText: { color: brandColors.onSurface, opacity: 0.5, marginTop: 12, fontSize: 14 },

  // List
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12, opacity: 0.3 },
  emptyText: { color: brandColors.onSurface, opacity: 0.5, fontSize: 16, fontWeight: '700' },
  emptySubtext: { color: brandColors.onSurface, opacity: 0.3, fontSize: 13, marginTop: 4 },
  list: { paddingHorizontal: 16, paddingBottom: 110, gap: 20 },

  // Card
  card: {
    backgroundColor: brandColors.surface,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: brandColors.outline,
  },
  photoArea: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  photoIcon: {
    fontSize: 80,
    opacity: 0.18,
  },
  photoScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: brandColors.surface,
    opacity: 0.6,
  },
  photoTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  gymLogo: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: brandColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: brandColors.outline,
  },
  gymLogoText: {
    color: brandColors.onSurface,
    fontSize: 18,
    fontWeight: '800',
  },
  ratingBadge: {
    backgroundColor: '#00000070',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  ratingText: { color: '#FFD700', fontSize: 13, fontWeight: '700' },

  // Card body
  cardBody: { padding: 16, gap: 10 },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  gymName: {
    color: brandColors.onBackground,
    fontWeight: '800',
    fontSize: 20,
    flex: 1,
    marginRight: 8,
  },
  priceBlock: { alignItems: 'flex-end' },
  fromLabel: {
    color: brandColors.onSurface + '60',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  fromPrice: { color: brandColors.onBackground, fontWeight: '800', fontSize: 16 },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  gymAddress: {
    color: brandColors.onSurface + '70',
    fontSize: 13,
    flex: 1,
  },
  distanceBadge: {
    backgroundColor: brandColors.primary + '20',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 8,
  },
  distanceText: {
    color: brandColors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  amenityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  amenityChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: brandColors.outline,
    backgroundColor: brandColors.surfaceVariant,
  },
  amenityText: {
    color: brandColors.onSurface + '90',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  bookBtn: {
    backgroundColor: brandColors.primary,
    borderRadius: 14,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  bookBtnText: { color: '#000', fontSize: 15, fontWeight: '800', letterSpacing: 0.3 },
});
