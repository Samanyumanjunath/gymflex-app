import { useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth';
import { useAdminStore, AdminGym } from '@/store/admin';
import { brandColors } from '@/config/theme';

export default function AdminDashboard() {
  const { user, signOut } = useAuthStore();
  const { gyms, isInitialized, initialize } = useAdminStore();

  useEffect(() => { initialize(); }, []);

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  if (!isInitialized) return null;

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor={brandColors.background} />

      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.greeting}>Admin Panel</Text>
          <Text style={s.subtitle}>Manage gyms & partners</Text>
        </View>
        <TouchableOpacity onPress={handleSignOut} style={s.signOutBtn}>
          <Ionicons name="log-out-outline" size={20} color="#FF5252" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={s.statsRow}>
        <View style={s.statCard}>
          <Text style={s.statValue}>{gyms.length}</Text>
          <Text style={s.statLabel}>Gyms Onboarded</Text>
        </View>
        <View style={s.statCard}>
          <Text style={s.statValue}>
            {new Set(gyms.map((g) => g.ownerPhone)).size}
          </Text>
          <Text style={s.statLabel}>Partners</Text>
        </View>
        <View style={s.statCard}>
          <Text style={s.statValue}>
            {new Set(gyms.map((g) => g.city)).size}
          </Text>
          <Text style={s.statLabel}>Cities</Text>
        </View>
      </View>

      {/* Add Gym CTA */}
      <TouchableOpacity
        style={s.addBtn}
        onPress={() => router.push('/(admin)/onboard-gym')}
        activeOpacity={0.85}
      >
        <Ionicons name="add-circle" size={22} color="#000" />
        <Text style={s.addBtnText}>Onboard New Gym</Text>
      </TouchableOpacity>

      {/* Gym List */}
      <Text style={s.sectionTitle}>Onboarded Gyms</Text>
      <FlatList
        data={gyms}
        keyExtractor={(item) => item.id}
        contentContainerStyle={s.list}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={s.emptyWrap}>
            <Ionicons name="business-outline" size={48} color={brandColors.onSurface + '30'} />
            <Text style={s.emptyText}>No gyms onboarded yet</Text>
            <Text style={s.emptyHint}>
              Tap "Onboard New Gym" to add a gym and assign an owner
            </Text>
          </View>
        }
        renderItem={({ item }) => <GymRow gym={item} />}
      />
    </View>
  );
}

function GymRow({ gym }: { gym: AdminGym }) {
  const removeGym = useAdminStore((s) => s.removeGym);

  return (
    <View style={s.gymRow}>
      <View style={s.gymIcon}>
        <Text style={s.gymIconText}>
          {gym.name?.[0]?.toUpperCase() ?? 'G'}
        </Text>
      </View>
      <View style={s.gymInfo}>
        <Text style={s.gymName}>{gym.name}</Text>
        <Text style={s.gymMeta}>
          {gym.city} · Owner: {gym.ownerName}
        </Text>
        <Text style={s.gymPhone}>{gym.ownerPhone}</Text>
      </View>
      <TouchableOpacity onPress={() => removeGym(gym.id)} style={s.removeBtn}>
        <Ionicons name="trash-outline" size={18} color="#FF5252" />
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  greeting: { color: brandColors.onBackground, fontWeight: '800', fontSize: 24 },
  subtitle: { color: brandColors.onSurface + '70', fontSize: 13, marginTop: 2 },
  signOutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: brandColors.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#FF525230',
  },
  statsRow: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 10, marginBottom: 16,
  },
  statCard: {
    flex: 1, backgroundColor: brandColors.surface, borderRadius: 14,
    padding: 14, alignItems: 'center',
    borderWidth: 1, borderColor: brandColors.outline,
  },
  statValue: { color: brandColors.primary, fontSize: 22, fontWeight: '800' },
  statLabel: { color: brandColors.onSurface + '70', fontSize: 11, fontWeight: '600', marginTop: 4 },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, marginHorizontal: 20, marginBottom: 20,
    backgroundColor: brandColors.primary, borderRadius: 14,
    height: 52,
  },
  addBtnText: { color: '#000', fontSize: 15, fontWeight: '800' },
  sectionTitle: {
    color: brandColors.onSurface + '80', fontSize: 12, fontWeight: '700',
    letterSpacing: 0.8, paddingHorizontal: 20, marginBottom: 10,
  },
  list: { paddingHorizontal: 20, paddingBottom: 100, gap: 10 },
  emptyWrap: { alignItems: 'center', paddingTop: 40, gap: 8 },
  emptyText: { color: brandColors.onSurface + '60', fontSize: 15, fontWeight: '600' },
  emptyHint: {
    color: brandColors.onSurface + '40', fontSize: 13, textAlign: 'center',
    paddingHorizontal: 40,
  },
  gymRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: brandColors.surface, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  gymIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: brandColors.secondary + '20',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: brandColors.secondary + '40',
  },
  gymIconText: { color: brandColors.secondary, fontSize: 18, fontWeight: '800' },
  gymInfo: { flex: 1 },
  gymName: { color: brandColors.onBackground, fontWeight: '700', fontSize: 15 },
  gymMeta: { color: brandColors.onSurface + '70', fontSize: 12, marginTop: 2 },
  gymPhone: { color: brandColors.primary, fontSize: 12, fontWeight: '600', marginTop: 1 },
  removeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#FF525212', alignItems: 'center', justifyContent: 'center',
  },
});
