import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, StatusBar, KeyboardAvoidingView, Platform, Alert, Image, ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAdminStore } from '@/store/admin';
import { brandColors } from '@/config/theme';

const CITIES = ['Bengaluru', 'Chennai', 'Coimbatore', 'Mysore'];
const ALL_AMENITIES = [
  'Dumbbells', 'Cardio', 'Free Weights', 'AC', 'WiFi',
  'Parking', 'Lockers', 'Pool', 'Steam Room', 'Personal Training',
];
const MAX_PHOTOS = 5;

export default function OnboardGymScreen() {
  const onboardGym = useAdminStore((s) => s.onboardGym);

  const [gymName, setGymName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [capacity, setCapacity] = useState('50');
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit =
    gymName.trim().length >= 3 &&
    address.trim().length >= 5 &&
    city.length > 0 &&
    amenities.length >= 1 &&
    ownerName.trim().length >= 2 &&
    ownerPhone.trim().length >= 10 &&
    !isSubmitting;

  const pickPhotos = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Allow photo library access to add gym photos.');
      return;
    }

    const remaining = MAX_PHOTOS - photoUris.length;
    if (remaining <= 0) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.8,
      aspect: [16, 9],
    });

    if (!result.canceled) {
      const newUris = result.assets.map((a) => a.uri);
      setPhotoUris((prev) => [...prev, ...newUris].slice(0, MAX_PHOTOS));
    }
  };

  const removePhoto = (index: number) => {
    setPhotoUris((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    const { error } = await onboardGym(
      {
        name: gymName.trim(),
        address: address.trim(),
        city,
        amenities,
        capacity: parseInt(capacity) || 50,
        openTime,
        closeTime,
        ownerName: ownerName.trim(),
        ownerPhone: ownerPhone.trim(),
        contactPhone: contactPhone.trim() || ownerPhone.trim(),
        lat: parseFloat(latitude) || 0,
        lng: parseFloat(longitude) || 0,
        photos: [],
      },
      photoUris,
    );
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Error', `Failed to onboard gym:\n${error}`);
      return;
    }
    Alert.alert(
      'Gym Onboarded',
      `${gymName} has been added.\n\nOwner ${ownerName} can now log in with phone ${ownerPhone} to access their Partner Dashboard.`,
      [{ text: 'OK', onPress: () => router.back() }],
    );
  };

  const toggleAmenity = (a: string) => {
    setAmenities((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={brandColors.onSurface} />
        </TouchableOpacity>
        <Text style={s.title}>Onboard New Gym</Text>
      </View>

      <ScrollView
        style={s.scroll}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Gym Details */}
        <Text style={s.sectionTitle}>GYM DETAILS</Text>

        <Text style={s.label}>Gym Name</Text>
        <TextInput
          style={s.input}
          placeholder="e.g. Iron Paradise Gym"
          placeholderTextColor={brandColors.onSurface + '40'}
          value={gymName}
          onChangeText={setGymName}
        />

        <Text style={s.label}>Address</Text>
        <TextInput
          style={s.input}
          placeholder="Full address"
          placeholderTextColor={brandColors.onSurface + '40'}
          value={address}
          onChangeText={setAddress}
        />

        <Text style={s.label}>City</Text>
        <View style={s.chipRow}>
          {CITIES.map((c) => (
            <TouchableOpacity
              key={c}
              style={[s.chip, city === c && s.chipActive]}
              onPress={() => setCity(c)}
            >
              <Text style={[s.chipText, city === c && s.chipTextActive]}>{c}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.label}>Amenities</Text>
        <View style={s.chipRow}>
          {ALL_AMENITIES.map((a) => (
            <TouchableOpacity
              key={a}
              style={[s.chip, amenities.includes(a) && s.chipActive]}
              onPress={() => toggleAmenity(a)}
            >
              <Text style={[s.chipText, amenities.includes(a) && s.chipTextActive]}>{a}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.row}>
          <View style={s.halfField}>
            <Text style={s.label}>Capacity</Text>
            <TextInput
              style={s.input}
              placeholder="50"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={capacity}
              onChangeText={setCapacity}
              keyboardType="numeric"
            />
          </View>
          <View style={s.halfField}>
            <Text style={s.label}>Open</Text>
            <TextInput
              style={s.input}
              placeholder="06:00"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={openTime}
              onChangeText={setOpenTime}
            />
          </View>
          <View style={s.halfField}>
            <Text style={s.label}>Close</Text>
            <TextInput
              style={s.input}
              placeholder="22:00"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={closeTime}
              onChangeText={setCloseTime}
            />
          </View>
        </View>

        {/* Owner Details */}
        <Text style={[s.sectionTitle, { marginTop: 24 }]}>GYM OWNER</Text>

        <Text style={s.label}>Owner Name</Text>
        <TextInput
          style={s.input}
          placeholder="Full name of the gym owner"
          placeholderTextColor={brandColors.onSurface + '40'}
          value={ownerName}
          onChangeText={setOwnerName}
        />

        <Text style={s.label}>Owner Phone (login credential)</Text>
        <TextInput
          style={s.input}
          placeholder="10-digit phone number"
          placeholderTextColor={brandColors.onSurface + '40'}
          value={ownerPhone}
          onChangeText={setOwnerPhone}
          keyboardType="phone-pad"
          maxLength={10}
        />
        <Text style={s.hint}>
          This phone number will be the owner's login. They can sign in with OTP and will be routed to their Partner Dashboard automatically.
        </Text>

        {/* Contact & Location */}
        <Text style={[s.sectionTitle, { marginTop: 24 }]}>CONTACT & LOCATION</Text>

        <Text style={s.label}>Gym Contact Phone (shown to users)</Text>
        <TextInput
          style={s.input}
          placeholder="Same as owner phone if blank"
          placeholderTextColor={brandColors.onSurface + '40'}
          value={contactPhone}
          onChangeText={setContactPhone}
          keyboardType="phone-pad"
          maxLength={10}
        />

        <View style={s.row}>
          <View style={s.halfField}>
            <Text style={s.label}>Latitude</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 12.9352"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={latitude}
              onChangeText={setLatitude}
              keyboardType="decimal-pad"
            />
          </View>
          <View style={s.halfField}>
            <Text style={s.label}>Longitude</Text>
            <TextInput
              style={s.input}
              placeholder="e.g. 77.6245"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={longitude}
              onChangeText={setLongitude}
              keyboardType="decimal-pad"
            />
          </View>
        </View>
        <Text style={s.hint}>
          Find coordinates on Google Maps: long-press the gym location, tap the coordinates that appear.
        </Text>

        {/* Gym Photos */}
        <Text style={[s.sectionTitle, { marginTop: 24 }]}>GYM PHOTOS</Text>
        <Text style={s.photoHint}>
          Add up to {MAX_PHOTOS} photos. First photo will be used as the cover image.
        </Text>

        <View style={s.photoGrid}>
          {photoUris.map((uri, i) => (
            <View key={i} style={s.photoThumb}>
              <Image source={{ uri }} style={s.thumbImage} />
              {i === 0 && (
                <View style={s.coverBadge}>
                  <Text style={s.coverBadgeText}>COVER</Text>
                </View>
              )}
              <TouchableOpacity style={s.removeBtn} onPress={() => removePhoto(i)}>
                <Ionicons name="close-circle" size={22} color="#ef4444" />
              </TouchableOpacity>
            </View>
          ))}

          {photoUris.length < MAX_PHOTOS && (
            <TouchableOpacity style={s.addPhotoBtn} onPress={pickPhotos}>
              <Ionicons name="camera-outline" size={28} color={brandColors.primary} />
              <Text style={s.addPhotoText}>
                {photoUris.length === 0 ? 'Add Photos' : 'Add More'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Submit */}
      <View style={s.bottomBar}>
        <TouchableOpacity
          style={[s.submitBtn, !canSubmit && s.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={!canSubmit}
          activeOpacity={0.85}
        >
          {isSubmitting ? (
            <View style={s.submitRow}>
              <ActivityIndicator size="small" color="#000" />
              <Text style={s.submitBtnText}>
                {photoUris.length > 0 ? 'Uploading Photos…' : 'Saving…'}
              </Text>
            </View>
          ) : (
            <Text style={s.submitBtnText}>Onboard Gym</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: brandColors.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: brandColors.outline,
  },
  title: { color: brandColors.onBackground, fontWeight: '800', fontSize: 20 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20 },
  sectionTitle: {
    color: brandColors.secondary, fontSize: 12, fontWeight: '800',
    letterSpacing: 1, marginBottom: 12,
  },
  label: {
    color: brandColors.onSurface + '80', fontSize: 12, fontWeight: '600',
    marginBottom: 6, marginTop: 12,
  },
  input: {
    backgroundColor: brandColors.surface, borderRadius: 12,
    paddingHorizontal: 16, height: 48,
    color: brandColors.onSurface, fontSize: 15,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: brandColors.surface,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  chipActive: {
    backgroundColor: brandColors.primary + '20',
    borderColor: brandColors.primary,
  },
  chipText: { color: brandColors.onSurface, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: brandColors.primary },
  row: { flexDirection: 'row', gap: 10 },
  halfField: { flex: 1 },
  hint: {
    color: brandColors.onSurface + '50', fontSize: 12, marginTop: 6,
    lineHeight: 17,
  },
  photoHint: {
    color: brandColors.onSurface + '50', fontSize: 12, marginBottom: 12, lineHeight: 17,
  },
  photoGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4,
  },
  photoThumb: {
    width: 100, height: 100, borderRadius: 10, overflow: 'hidden',
    position: 'relative',
  },
  thumbImage: { width: '100%', height: '100%' },
  coverBadge: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: brandColors.primary + 'CC',
    paddingVertical: 3, alignItems: 'center',
  },
  coverBadgeText: { color: '#000', fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  removeBtn: {
    position: 'absolute', top: 4, right: 4,
    backgroundColor: brandColors.background + 'CC', borderRadius: 11,
  },
  addPhotoBtn: {
    width: 100, height: 100, borderRadius: 10,
    borderWidth: 1.5, borderColor: brandColors.primary,
    borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: 6,
    backgroundColor: brandColors.primary + '10',
  },
  addPhotoText: { color: brandColors.primary, fontSize: 12, fontWeight: '700' },
  bottomBar: {
    padding: 20, paddingBottom: 36,
    borderTopWidth: 1, borderTopColor: brandColors.outline,
    backgroundColor: brandColors.background,
  },
  submitBtn: {
    backgroundColor: brandColors.primary, borderRadius: 14,
    height: 52, alignItems: 'center', justifyContent: 'center',
  },
  submitBtnDisabled: { opacity: 0.4 },
  submitBtnText: { color: '#000', fontSize: 16, fontWeight: '800' },
  submitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
