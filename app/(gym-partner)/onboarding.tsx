import { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ScrollView, StatusBar, KeyboardAvoidingView, Platform,
} from 'react-native';
import { router } from 'expo-router';
import { usePartnerStore, GymProfile } from '@/store/partner';
import { brandColors } from '@/config/theme';

const TOTAL_STEPS = 6;
const CITIES = ['Bengaluru', 'Chennai', 'Coimbatore', 'Mysore'];
const ALL_AMENITIES = ['Dumbbells', 'Cardio', 'Free Weights', 'AC', 'WiFi', 'Parking', 'Lockers', 'Pool', 'Steam Room', 'Personal Training'];
const AMENITY_ICONS: Record<string, string> = {
  'Dumbbells': '🏋️', 'Cardio': '🏃', 'Free Weights': '💪',
  'AC': '❄️', 'WiFi': '📶', 'Parking': '🅿️', 'Lockers': '🔒',
  'Pool': '🏊', 'Steam Room': '♨️', 'Personal Training': '👨‍💼',
};

export default function OnboardingScreen() {
  const completeOnboarding = usePartnerStore((s) => s.completeOnboarding);
  const [step, setStep] = useState(1);

  // Form state
  const [gymName, setGymName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [capacity, setCapacity] = useState('50');
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [upiId, setUpiId] = useState('');

  const canProceed = () => {
    switch (step) {
      case 1: return gymName.trim().length >= 3;
      case 2: return address.trim().length >= 5 && city.length > 0;
      case 3: return amenities.length >= 1;
      case 4: return parseInt(capacity) > 0;
      case 5: return ownerName.trim().length >= 2 && phone.trim().length >= 10;
      case 6: return true;
      default: return false;
    }
  };

  const handleNext = async () => {
    if (step < TOTAL_STEPS) {
      setStep(step + 1);
    } else {
      const profile: GymProfile = {
        gymName, address, city, amenities,
        capacity: parseInt(capacity),
        openTime, closeTime, ownerName, phone,
        bankAccount: bankAccount || '••••••••1234',
        upiId: upiId || 'gym@upi',
      };
      await completeOnboarding(profile);
      router.replace('/(gym-partner)/dashboard');
    }
  };

  const toggleAmenity = (a: string) => {
    setAmenities((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar barStyle="light-content" />

      {/* Progress bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${(step / TOTAL_STEPS) * 100}%` }]} />
        </View>
        <Text style={styles.stepText}>Step {step} of {TOTAL_STEPS}</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <StepWrapper title="Your Gym Name" subtitle="What's your gym called?">
            <TextInput
              style={styles.input}
              placeholder="e.g. Iron Paradise Gym"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={gymName}
              onChangeText={setGymName}
              autoFocus
            />
            <View style={styles.demoBanner}>
              <Text style={styles.demoText}>DEMO — fill any sample data to continue</Text>
            </View>
          </StepWrapper>
        )}

        {step === 2 && (
          <StepWrapper title="Location" subtitle="Where is your gym located?">
            <TextInput
              style={styles.input}
              placeholder="Full address"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={address}
              onChangeText={setAddress}
            />
            <Text style={styles.fieldLabel}>City</Text>
            <View style={styles.chipRow}>
              {CITIES.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, city === c && styles.chipActive]}
                  onPress={() => setCity(c)}
                >
                  <Text style={[styles.chipText, city === c && styles.chipTextActive]}>{c}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </StepWrapper>
        )}

        {step === 3 && (
          <StepWrapper title="Amenities" subtitle="Select what your gym offers">
            <View style={styles.amenityGrid}>
              {ALL_AMENITIES.map((a) => (
                <TouchableOpacity
                  key={a}
                  style={[styles.amenityTile, amenities.includes(a) && styles.amenityTileActive]}
                  onPress={() => toggleAmenity(a)}
                >
                  <Text style={styles.amenityIcon}>{AMENITY_ICONS[a] ?? '✓'}</Text>
                  <Text style={[styles.amenityLabel, amenities.includes(a) && styles.amenityLabelActive]}>
                    {a}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </StepWrapper>
        )}

        {step === 4 && (
          <StepWrapper title="Capacity & Hours" subtitle="Set your gym's capacity and operating hours">
            <Text style={styles.fieldLabel}>Max Capacity (people at once)</Text>
            <TextInput
              style={styles.input}
              placeholder="50"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={capacity}
              onChangeText={setCapacity}
              keyboardType="numeric"
            />
            <Text style={styles.fieldLabel}>Opening Time</Text>
            <View style={styles.timeRow}>
              {['05:00', '06:00', '07:00', '08:00'].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.timeChip, openTime === t && styles.chipActive]}
                  onPress={() => setOpenTime(t)}
                >
                  <Text style={[styles.chipText, openTime === t && styles.chipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.fieldLabel}>Closing Time</Text>
            <View style={styles.timeRow}>
              {['20:00', '21:00', '22:00', '23:00'].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.timeChip, closeTime === t && styles.chipActive]}
                  onPress={() => setCloseTime(t)}
                >
                  <Text style={[styles.chipText, closeTime === t && styles.chipTextActive]}>{t}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </StepWrapper>
        )}

        {step === 5 && (
          <StepWrapper title="Your Details" subtitle="We need this for payouts and support">
            <TextInput
              style={styles.input}
              placeholder="Owner / Manager Name"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={ownerName}
              onChangeText={setOwnerName}
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <TextInput
              style={styles.input}
              placeholder="Bank Account (optional for demo)"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={bankAccount}
              onChangeText={setBankAccount}
              keyboardType="numeric"
            />
            <TextInput
              style={styles.input}
              placeholder="UPI ID (optional for demo)"
              placeholderTextColor={brandColors.onSurface + '40'}
              value={upiId}
              onChangeText={setUpiId}
            />
          </StepWrapper>
        )}

        {step === 6 && (
          <StepWrapper title="You're all set!" subtitle="Review your gym profile before going live">
            <View style={styles.reviewCard}>
              <ReviewRow label="Gym Name" value={gymName} />
              <ReviewRow label="Address" value={`${address}, ${city}`} />
              <ReviewRow label="Amenities" value={amenities.join(', ') || 'None'} />
              <ReviewRow label="Capacity" value={`${capacity} people`} />
              <ReviewRow label="Hours" value={`${openTime} – ${closeTime}`} />
              <ReviewRow label="Owner" value={ownerName} />
            </View>
            <View style={[styles.demoBanner, { marginTop: 16 }]}>
              <Text style={styles.demoText}>DEMO — this profile will be stored locally</Text>
            </View>
          </StepWrapper>
        )}
      </ScrollView>

      {/* Bottom navigation */}
      <View style={styles.bottomBar}>
        {step > 1 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(step - 1)}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.nextBtn, !canProceed() && styles.nextBtnDisabled]}
          onPress={handleNext}
          disabled={!canProceed()}
        >
          <Text style={styles.nextBtnText}>
            {step === TOTAL_STEPS ? 'Go Live 🚀' : 'Continue →'}
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function StepWrapper({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <View style={styles.stepWrapper}>
      <Text style={styles.stepTitle}>{title}</Text>
      <Text style={styles.stepSubtitle}>{subtitle}</Text>
      <View style={styles.stepContent}>{children}</View>
    </View>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  progressContainer: {
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
    gap: 8,
  },
  progressBg: {
    height: 4, backgroundColor: brandColors.surface, borderRadius: 2,
  },
  progressFill: {
    height: 4, backgroundColor: brandColors.secondary, borderRadius: 2,
  },
  stepText: {
    color: brandColors.onSurface, opacity: 0.5, fontSize: 12, fontWeight: '600',
  },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingBottom: 20 },
  stepWrapper: { flex: 1 },
  stepTitle: {
    color: brandColors.onBackground, fontSize: 26, fontWeight: '800', marginBottom: 6,
  },
  stepSubtitle: {
    color: brandColors.onSurface, opacity: 0.5, fontSize: 14, marginBottom: 24,
  },
  stepContent: { gap: 12 },
  input: {
    backgroundColor: brandColors.surface, borderRadius: 12,
    paddingHorizontal: 16, height: 52,
    color: brandColors.onSurface, fontSize: 15,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  fieldLabel: {
    color: brandColors.onSurface, opacity: 0.6, fontSize: 12,
    fontWeight: '600', marginTop: 8, marginBottom: 4,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: brandColors.surface,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  chipActive: {
    backgroundColor: brandColors.secondary + '20',
    borderColor: brandColors.secondary,
  },
  chipText: { color: brandColors.onSurface, fontSize: 13, fontWeight: '600' },
  chipTextActive: { color: brandColors.secondary },
  amenityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  amenityTile: {
    width: '30%', paddingVertical: 12,
    backgroundColor: brandColors.surface,
    borderRadius: 12, borderWidth: 1, borderColor: brandColors.outline,
    alignItems: 'center', gap: 6,
  },
  amenityTileActive: {
    backgroundColor: brandColors.secondary + '20',
    borderColor: brandColors.secondary,
  },
  amenityIcon: { fontSize: 22 },
  amenityLabel: { color: brandColors.onSurface, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  amenityLabelActive: { color: brandColors.secondary },
  timeRow: { flexDirection: 'row', gap: 8 },
  timeChip: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    backgroundColor: brandColors.surface,
    borderWidth: 1, borderColor: brandColors.outline,
    alignItems: 'center',
  },
  reviewCard: {
    backgroundColor: brandColors.surface, borderRadius: 16,
    borderWidth: 1, borderColor: brandColors.outline, padding: 16, gap: 12,
  },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  reviewLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, flex: 1 },
  reviewValue: { color: brandColors.onSurface, fontSize: 13, fontWeight: '600', flex: 2, textAlign: 'right' },
  demoBanner: {
    backgroundColor: brandColors.secondary + '15',
    borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12,
    borderWidth: 1, borderColor: brandColors.secondary + '40',
  },
  demoText: { color: brandColors.secondary, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  bottomBar: {
    flexDirection: 'row', gap: 12,
    padding: 20, paddingBottom: 36,
    borderTopWidth: 1, borderTopColor: brandColors.outline,
    backgroundColor: brandColors.background,
  },
  backBtn: {
    flex: 1, height: 52, borderRadius: 12,
    backgroundColor: brandColors.surface,
    borderWidth: 1, borderColor: brandColors.outline,
    alignItems: 'center', justifyContent: 'center',
  },
  backBtnText: { color: brandColors.onSurface, fontSize: 15, fontWeight: '700' },
  nextBtn: {
    flex: 2, height: 52, borderRadius: 12,
    backgroundColor: brandColors.secondary,
    alignItems: 'center', justifyContent: 'center',
  },
  nextBtnDisabled: { opacity: 0.4 },
  nextBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
