import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, StatusBar, RefreshControl } from 'react-native';
import { usePartnerStore, PartnerBooking } from '@/store/partner';
import { brandColors } from '@/config/theme';

const FILTERS = ['All', 'Active', 'Used', 'Expired'] as const;
type FilterType = typeof FILTERS[number];

export default function PartnerBookings() {
  const { bookings, gymProfile, fetchBookings } = usePartnerStore();
  const [filter, setFilter] = useState<FilterType>('All');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchBookings(); }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchBookings();
    setRefreshing(false);
  };

  const filtered = bookings.filter((b) => {
    if (filter === 'All') return true;
    return b.status === filter.toLowerCase();
  });

  const sortedFiltered = [...filtered].sort(
    (a, b) => new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime()
  );

  const counts = {
    All: bookings.length,
    Active: bookings.filter((b) => b.status === 'active').length,
    Used: bookings.filter((b) => b.status === 'used').length,
    Expired: bookings.filter((b) => b.status === 'expired').length,
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerSub}>Partner Portal</Text>
        <Text style={styles.headerTitle}>{gymProfile?.gymName ?? 'Gym'} — Bookings</Text>
      </View>


      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, filter === f && styles.filterTabActive]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
              {f} ({counts[f]})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={sortedFiltered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={brandColors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No bookings yet</Text>
            <Text style={styles.emptyHint}>Pull to refresh</Text>
          </View>
        }
        renderItem={({ item }) => <BookingCard booking={item} />}
      />
    </View>
  );
}

function BookingCard({ booking }: { booking: PartnerBooking }) {
  const statusConfig = {
    active:  { color: brandColors.primary,   bg: brandColors.primary + '15',  label: 'Active' },
    used:    { color: brandColors.onSurface,  bg: brandColors.surface,          label: 'Used' },
    expired: { color: '#FF5252',              bg: '#FF525215',                  label: 'Expired' },
  };
  const cfg = statusConfig[booking.status];

  return (
    <View style={styles.card}>
      <View style={styles.cardLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{booking.userName[0]}</Text>
        </View>
      </View>
      <View style={styles.cardBody}>
        <Text style={styles.userName}>{booking.userName}</Text>
        {booking.userPhone ? (
          <Text style={styles.userPhone}>{booking.userPhone}</Text>
        ) : null}
        <Text style={styles.passInfo}>{booking.passName || booking.passType}</Text>
        <Text style={styles.timeInfo}>{formatDateTime(booking.bookedAt)}</Text>
        {booking.usedAt && (
          <Text style={styles.usedAt}>Used at: {formatDateTime(booking.usedAt)}</Text>
        )}
      </View>
      <View style={styles.cardRight}>
        <Text style={styles.amount}>₹{booking.passPrice}</Text>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>
    </View>
  );
}

function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: {
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16,
  },
  headerSub: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, fontWeight: '600' },
  headerTitle: { color: brandColors.onBackground, fontSize: 20, fontWeight: '800', marginTop: 2 },
  filterRow: {
    flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 12,
  },
  filterTab: {
    flex: 1, paddingVertical: 8, borderRadius: 8,
    backgroundColor: brandColors.surface,
    borderWidth: 1, borderColor: brandColors.outline,
    alignItems: 'center',
  },
  filterTabActive: {
    backgroundColor: brandColors.secondary + '20',
    borderColor: brandColors.secondary,
  },
  filterText: { color: brandColors.onSurface, opacity: 0.6, fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: brandColors.secondary, opacity: 1 },
  list: { paddingHorizontal: 20, paddingBottom: 100, gap: 10 },
  empty: { paddingTop: 60, alignItems: 'center', gap: 6 },
  emptyText: { color: brandColors.onSurface, opacity: 0.4, fontSize: 15 },
  emptyHint: { color: brandColors.onSurface, opacity: 0.3, fontSize: 12 },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: brandColors.surface, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  cardLeft: {},
  avatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: brandColors.secondary + '20',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: brandColors.secondary, fontSize: 16, fontWeight: '800' },
  cardBody: { flex: 1, gap: 2 },
  userName: { color: brandColors.onSurface, fontSize: 14, fontWeight: '700' },
  userPhone: { color: brandColors.onSurface, opacity: 0.45, fontSize: 11 },
  passInfo: { color: brandColors.onSurface, opacity: 0.6, fontSize: 12 },
  timeInfo: { color: brandColors.onSurface, opacity: 0.4, fontSize: 11 },
  usedAt: { color: brandColors.primary, fontSize: 11, fontWeight: '600' },
  cardRight: { alignItems: 'flex-end', gap: 6 },
  amount: { color: brandColors.primary, fontSize: 15, fontWeight: '800' },
  statusBadge: {
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
});
