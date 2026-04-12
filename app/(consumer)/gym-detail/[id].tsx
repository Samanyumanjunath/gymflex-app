import { useRef, useState } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity, StatusBar, Image,
  Dimensions, FlatList, Linking,
} from 'react-native';
import { Text } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useGymsStore } from '@/store/gyms';
import { brandColors } from '@/config/theme';
import { AMENITY_ICONS, GYM_GRADIENTS, MOCK_PASSES } from '@/config/mock-data';
import type { Pass } from '@/types/database';

const { width: SCREEN_W } = Dimensions.get('window');

export default function GymDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const getGymById = useGymsStore((s) => s.getGymById);
  const gym = getGymById(id);
  const [selectedPass, setSelectedPass] = useState<Pass>(MOCK_PASSES[0]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const gradientBg = GYM_GRADIENTS[(gym?.name?.length ?? 0) % GYM_GRADIENTS.length][0];

  if (!gym) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={{ color: brandColors.onSurface }}>Gym not found</Text>
      </View>
    );
  }

  const photos = gym.photos.length > 0 ? gym.photos : [];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Photo gallery / hero */}
      <View style={[styles.hero, { backgroundColor: gradientBg }]}>
        {photos.length > 0 ? (
          <>
            <FlatList
              data={photos}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(_, i) => String(i)}
              onMomentumScrollEnd={(e) => {
                setActivePhotoIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W));
              }}
              renderItem={({ item }) => (
                <Image
                  source={{ uri: item }}
                  style={{ width: SCREEN_W, height: 260 }}
                  resizeMode="cover"
                />
              )}
            />
            {/* Dot indicators */}
            {photos.length > 1 && (
              <View style={styles.dotRow}>
                {photos.map((_, i) => (
                  <View
                    key={i}
                    style={[styles.dot, i === activePhotoIndex && styles.dotActive]}
                  />
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={styles.heroPlaceholder}>
            <Text style={styles.heroAvatarText}>
              {gym.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
            </Text>
          </View>
        )}

        <View style={styles.heroScrim} />

        {/* Back button */}
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Gym info */}
        <Text variant="headlineMedium" style={styles.gymName}>{gym.name}</Text>
        <Text style={styles.gymAddress}>{gym.address}</Text>

        <View style={styles.heroMeta}>
          {gym.rating > 0 && (
            <View style={styles.metaBadge}>
              <Text style={styles.metaText}>★ {gym.rating.toFixed(1)}</Text>
            </View>
          )}
          {gym.capacity && (
            <View style={styles.metaBadge}>
              <Text style={styles.metaText}>👥 {gym.capacity}</Text>
            </View>
          )}
          {gym.distance_km != null && (
            <View style={styles.metaBadge}>
              <Text style={styles.metaText}>
                📍 {gym.distance_km < 1
                  ? `${Math.round(gym.distance_km * 1000)}m`
                  : `${gym.distance_km.toFixed(1)}km`}
              </Text>
            </View>
          )}
          {gym.open_time && gym.close_time && (
            <View style={[styles.metaBadge, styles.activeBadge]}>
              <Text style={styles.activeText}>{gym.open_time.slice(0, 5)} – {gym.close_time.slice(0, 5)}</Text>
            </View>
          )}
        </View>

        {/* Contact */}
        {gym.contact_phone && (
          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => Linking.openURL(`tel:${gym.contact_phone}`)}
          >
            <Ionicons name="call-outline" size={18} color={brandColors.primary} />
            <Text style={styles.contactText}>{gym.contact_phone}</Text>
            <Text style={styles.contactCta}>Call</Text>
          </TouchableOpacity>
        )}

        {/* Amenities */}
        <Text variant="titleMedium" style={styles.sectionTitle}>Amenities</Text>
        <View style={styles.amenityGrid}>
          {gym.amenities.map((a) => (
            <View key={a} style={styles.amenityItem}>
              <Text style={styles.amenityIcon}>{AMENITY_ICONS[a] ?? '✓'}</Text>
              <Text style={styles.amenityLabel}>{a}</Text>
            </View>
          ))}
        </View>

        {/* Pass selection */}
        <Text variant="titleMedium" style={styles.sectionTitle}>Choose a Pass</Text>
        <View style={styles.passGrid}>
          {MOCK_PASSES.map((pass) => (
            <TouchableOpacity
              key={pass.id}
              style={[styles.passCard, selectedPass.id === pass.id && styles.passCardSelected]}
              onPress={() => setSelectedPass(pass)}
            >
              {selectedPass.id === pass.id && (
                <View style={styles.passSelectedDot} />
              )}
              <Text style={styles.passName}>{pass.name}</Text>
              <Text style={styles.passValidity}>
                {pass.type === '5visit' ? '5 visits' : `${pass.validity_hours}h access`}
              </Text>
              <Text style={styles.passPrice}>₹{pass.price}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* About */}
        <Text variant="titleMedium" style={styles.sectionTitle}>About</Text>
        <Text style={styles.aboutText}>
          {gym.name} is a well-equipped independent gym offering flexible access passes.
          No long-term commitments — just show up, scan your QR code, and train.
        </Text>

        <View style={styles.bottomPad} />
      </ScrollView>

      {/* Bottom CTA */}
      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.selectedPassLabel}>{selectedPass.name}</Text>
          <Text style={styles.selectedPassPrice}>₹{selectedPass.price}</Text>
        </View>
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() =>
            router.push({
              pathname: '/(consumer)/checkout',
              params: { gymId: gym.id, passId: selectedPass.id },
            })
          }
        >
          <Text style={styles.bookBtnText}>Book Now</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  hero: { position: 'relative', height: 260, overflow: 'hidden' },
  heroScrim: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 80,
    backgroundColor: brandColors.background,
    opacity: 0.5,
  },
  heroPlaceholder: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  heroAvatarText: { color: brandColors.primary, fontSize: 40, fontWeight: '900', opacity: 0.3 },
  backBtn: {
    position: 'absolute', top: 52, left: 16,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#00000060', alignItems: 'center', justifyContent: 'center',
  },
  dotRow: {
    position: 'absolute', bottom: 12,
    flexDirection: 'row', alignSelf: 'center', gap: 6,
    left: 0, right: 0, justifyContent: 'center',
  },
  dot: {
    width: 7, height: 7, borderRadius: 4,
    backgroundColor: '#ffffff50',
  },
  dotActive: { backgroundColor: brandColors.primary, width: 20 },
  gymName: { color: brandColors.onBackground, fontWeight: '800', marginBottom: 4 },
  gymAddress: { color: brandColors.onSurface, opacity: 0.6, fontSize: 14, marginBottom: 12 },
  heroMeta: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 16 },
  metaBadge: {
    backgroundColor: brandColors.surface, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  metaText: { color: brandColors.onSurface, fontSize: 13, fontWeight: '600' },
  activeBadge: { backgroundColor: brandColors.primary + '15', borderColor: brandColors.primary + '40' },
  activeText: { color: brandColors.primary, fontSize: 13, fontWeight: '700' },
  contactRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: brandColors.surface, borderRadius: 12,
    padding: 14, marginBottom: 20,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  contactText: { color: brandColors.onSurface, fontSize: 15, fontWeight: '600', flex: 1 },
  contactCta: { color: brandColors.primary, fontSize: 14, fontWeight: '700' },
  content: { padding: 20 },
  sectionTitle: {
    color: brandColors.onBackground, fontWeight: '700',
    marginBottom: 12, marginTop: 8,
  },
  amenityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  amenityItem: {
    backgroundColor: brandColors.surface, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 10,
    alignItems: 'center', gap: 4, minWidth: 80,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  amenityIcon: { fontSize: 22 },
  amenityLabel: { color: brandColors.onSurface, fontSize: 12, fontWeight: '600' },
  passGrid: { gap: 10, marginBottom: 24 },
  passCard: {
    backgroundColor: brandColors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1.5, borderColor: brandColors.outline,
    flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  passCardSelected: {
    borderColor: brandColors.primary,
    backgroundColor: brandColors.primary + '12',
  },
  passSelectedDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: brandColors.primary,
  },
  passName: { color: brandColors.onSurface, fontWeight: '700', fontSize: 15, flex: 1 },
  passValidity: { color: brandColors.onSurface, opacity: 0.5, fontSize: 12 },
  passPrice: { color: brandColors.primary, fontWeight: '800', fontSize: 18 },
  aboutText: { color: brandColors.onSurface, opacity: 0.7, lineHeight: 22, marginBottom: 8 },
  bottomPad: { height: 100 },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: brandColors.surface,
    borderTopWidth: 1, borderTopColor: brandColors.outline,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16, paddingBottom: 32,
  },
  selectedPassLabel: { color: brandColors.onSurface, opacity: 0.6, fontSize: 12 },
  selectedPassPrice: { color: brandColors.onBackground, fontWeight: '800', fontSize: 22 },
  bookBtn: {
    backgroundColor: brandColors.primary, borderRadius: 14,
    paddingHorizontal: 32, paddingVertical: 14,
  },
  bookBtnText: { color: '#000', fontWeight: '900', fontSize: 16 },
});
