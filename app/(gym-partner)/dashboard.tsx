import { useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/store/auth';
import { usePartnerStore, DailyRevenue } from '@/store/partner';
import { brandColors } from '@/config/theme';

export default function PartnerDashboard() {
  const { signOut } = useAuthStore();
  const {
    gymProfile, bookings, fetchBookings,
    todayRevenue, weekRevenue, monthRevenue, pendingPayout,
    weeklyRevenue, activeSlots, totalSlots,
  } = usePartnerStore();

  // Refresh bookings every time the dashboard comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [fetchBookings])
  );

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime())
    .slice(0, 4);

  const todayActive = bookings.filter((b) => b.status === 'active').length;
  const todayUsed = bookings.filter((b) => b.status === 'used').length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>Partner Dashboard</Text>
          <Text style={styles.gymName}>{gymProfile?.gymName ?? 'Your Gym'}</Text>
        </View>
        <TouchableOpacity
          style={styles.scanBtn}
          onPress={() => router.push('/(gym-partner)/qr-scanner')}
        >
          <Text style={styles.scanBtnText}>Scan QR</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSignOut} style={styles.signOutBtn}>
          <Ionicons name="log-out-outline" size={20} color="#FF5252" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* KPI row */}
        <View style={styles.kpiRow}>
          <KPICard label="Today" value={`₹${todayRevenue.toLocaleString()}`} accent={brandColors.secondary} />
          <KPICard label="This Week" value={`₹${weekRevenue.toLocaleString()}`} accent={brandColors.primary} />
        </View>
        <View style={styles.kpiRow}>
          <KPICard label="This Month" value={`₹${monthRevenue.toLocaleString()}`} accent="#7B61FF" />
          <KPICard label="Pending Payout" value={`₹${pendingPayout.toLocaleString()}`} accent="#00BCD4" />
        </View>

        {/* Occupancy strip */}
        <View style={styles.occupancyCard}>
          <View style={styles.occupancyHeader}>
            <Text style={styles.sectionTitle}>Today's Traffic</Text>
            <Text style={styles.occupancyBadge}>{todayActive} active · {todayUsed} visited</Text>
          </View>
          <View style={styles.slotBar}>
            <View style={[styles.slotFill, { flex: activeSlots }]} />
            <View style={{ flex: totalSlots - activeSlots }} />
          </View>
          <Text style={styles.slotLabel}>{activeSlots}/{totalSlots} slots active</Text>
        </View>

        {/* 7-Day Revenue Chart */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Revenue — Last 7 Days</Text>
          <MiniBarChart data={weeklyRevenue} />
        </View>

        {/* Recent activity */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.sectionTitle}>Recent Bookings</Text>
            <TouchableOpacity onPress={() => router.push('/(gym-partner)/bookings')}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          {recentBookings.map((b) => (
            <ActivityRow
              key={b.id}
              name={b.userName}
              pass={b.passType}
              amount={b.passPrice}
              status={b.status}
              time={formatTime(b.bookedAt)}
            />
          ))}
        </View>

        {/* Quick actions */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionRow}>
            <ActionBtn label="Manage Slots" icon="🗓️" onPress={() => router.push('/(gym-partner)/availability')} />
            <ActionBtn label="View Payouts" icon="💰" onPress={() => router.push('/(gym-partner)/payouts')} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function KPICard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <View style={[styles.kpiCard, { borderLeftColor: accent, borderLeftWidth: 3 }]}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={[styles.kpiValue, { color: accent }]}>{value}</Text>
    </View>
  );
}

const CHART_H = 80; // px for the bar area

function MiniBarChart({ data }: { data: DailyRevenue[] }) {
  const max = Math.max(...data.map((d) => d.amount), 1);
  return (
    <View style={styles.chartContainer}>
      {data.map((d, i) => {
        const barH = Math.max((d.amount / max) * CHART_H, 4);
        const isToday = i === data.length - 1;
        return (
          <View key={d.label} style={styles.barWrapper}>
            <Text style={styles.barAmount}>
              {d.amount >= 1000 ? `${(d.amount / 1000).toFixed(1)}k` : d.amount}
            </Text>
            <View style={[styles.barFill, {
              height: barH,
              backgroundColor: isToday ? brandColors.secondary : brandColors.primary + '80',
            }]} />
            <Text style={[styles.barLabel, isToday && { color: brandColors.secondary }]}>
              {d.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function ActivityRow({
  name, pass, amount, status, time,
}: { name: string; pass: string; amount: number; status: string; time: string }) {
  const statusColor =
    status === 'active' ? brandColors.primary
    : status === 'used' ? brandColors.onSurface + '60'
    : '#FF5252';

  return (
    <View style={styles.activityRow}>
      <View style={styles.activityAvatar}>
        <Text style={styles.activityAvatarText}>{name[0]}</Text>
      </View>
      <View style={styles.activityInfo}>
        <Text style={styles.activityName}>{name}</Text>
        <Text style={styles.activityPass}>{pass} · {time}</Text>
      </View>
      <View style={styles.activityRight}>
        <Text style={styles.activityAmount}>₹{amount}</Text>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      </View>
    </View>
  );
}

function ActionBtn({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.actionBtn} onPress={onPress}>
      <Text style={styles.actionIcon}>{icon}</Text>
      <Text style={styles.actionLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  return `${diffH}h ago`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
  },
  greeting: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, fontWeight: '600' },
  gymName: { color: brandColors.onBackground, fontSize: 22, fontWeight: '800', marginTop: 2 },
  scanBtn: {
    backgroundColor: brandColors.secondary, borderRadius: 10,
    paddingHorizontal: 16, paddingVertical: 8,
  },
  scanBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  signOutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: brandColors.surface, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#FF525230', marginLeft: 8,
  },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100, gap: 14 },
  kpiRow: { flexDirection: 'row', gap: 12 },
  kpiCard: {
    flex: 1, backgroundColor: brandColors.surface,
    borderRadius: 14, padding: 16, gap: 6,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  kpiLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 12, fontWeight: '600' },
  kpiValue: { fontSize: 20, fontWeight: '900' },
  occupancyCard: {
    backgroundColor: brandColors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: brandColors.outline, gap: 10,
  },
  occupancyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  occupancyBadge: { color: brandColors.onSurface, opacity: 0.5, fontSize: 12, fontWeight: '600' },
  slotBar: {
    height: 8, borderRadius: 4, flexDirection: 'row',
    backgroundColor: brandColors.background, overflow: 'hidden',
  },
  slotFill: { backgroundColor: brandColors.secondary, borderRadius: 4 },
  slotLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 12 },
  card: {
    backgroundColor: brandColors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: brandColors.outline, gap: 12,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: brandColors.onBackground, fontSize: 15, fontWeight: '700' },
  seeAll: { color: brandColors.secondary, fontSize: 13, fontWeight: '600' },
  // Chart
  chartContainer: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: CHART_H + 36 },
  barWrapper: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  barAmount: { color: brandColors.onSurface, fontSize: 9, opacity: 0.6 },
  barFill: { width: '100%', borderRadius: 4 },
  barLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 10, fontWeight: '600' },
  // Activity
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  activityAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: brandColors.secondary + '20',
    alignItems: 'center', justifyContent: 'center',
  },
  activityAvatarText: { color: brandColors.secondary, fontSize: 15, fontWeight: '800' },
  activityInfo: { flex: 1 },
  activityName: { color: brandColors.onSurface, fontSize: 14, fontWeight: '600' },
  activityPass: { color: brandColors.onSurface, opacity: 0.5, fontSize: 12 },
  activityRight: { alignItems: 'flex-end', gap: 4 },
  activityAmount: { color: brandColors.primary, fontSize: 14, fontWeight: '700' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  // Action buttons
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1, paddingVertical: 14, borderRadius: 12,
    backgroundColor: brandColors.background,
    borderWidth: 1, borderColor: brandColors.outline,
    alignItems: 'center', gap: 6,
  },
  actionIcon: { fontSize: 24 },
  actionLabel: { color: brandColors.onSurface, fontSize: 12, fontWeight: '700' },
});
