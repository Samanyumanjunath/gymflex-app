import { useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { router } from 'expo-router';
import { useBookingsStore } from '@/store/bookings';
import { brandColors } from '@/config/theme';

const STATUS_CONFIG = {
  paid:    { label: '● Active', color: brandColors.primary },
  used:    { label: '✓ Used',   color: brandColors.onSurface },
  expired: { label: '✗ Expired', color: '#FF5252' },
};

export default function HistoryScreen() {
  const { bookings, isLoading, loadBookings, removeBooking } = useBookingsStore();

  useEffect(() => { loadBookings(); }, []);

  const active = bookings.filter((b) => b.status === 'paid');
  const past   = bookings.filter((b) => b.status !== 'paid');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>My Passes</Text>
        {active.length > 0 && (
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{active.length} active</Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={brandColors.primary} />
        </View>
      ) : bookings.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🎟️</Text>
          <Text style={styles.emptyTitle}>No passes yet</Text>
          <Text style={styles.emptySub}>Book your first gym session to get started</Text>
          <TouchableOpacity style={styles.discoverBtn} onPress={() => router.replace('/(consumer)/home')}>
            <Text style={styles.discoverBtnText}>Discover Gyms</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const status = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.used;
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => {
                  if (item.status === 'paid') {
                    router.push({ pathname: '/(consumer)/qr-pass/[bookingId]', params: { bookingId: item.id } });
                  } else {
                    Alert.alert(
                      'Remove Pass',
                      `Remove "${item.gymName}" ${item.passName} from your history?`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Remove', style: 'destructive', onPress: () => removeBooking(item.id) },
                      ],
                    );
                  }
                }}
                activeOpacity={0.7}
              >
                <View style={styles.cardLeft}>
                  <View style={[styles.cardDot, { backgroundColor: status.color }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardGym} numberOfLines={1}>{item.gymName}</Text>
                    <Text style={styles.cardPass}>{item.passName}</Text>
                    <Text style={styles.cardDate}>
                      {new Date(item.bookedAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardRight}>
                  <Text style={styles.cardAmount}>₹{item.amount}</Text>
                  <Text style={[styles.cardStatus, { color: status.color }]}>{status.label}</Text>
                  {item.status === 'paid' ? (
                    <Text style={styles.viewQr}>View QR →</Text>
                  ) : (
                    <Text style={styles.removeHint}>Tap to remove</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 20, paddingTop: 56, paddingBottom: 16,
  },
  title: { color: brandColors.onBackground, fontWeight: '800' },
  activeBadge: {
    backgroundColor: brandColors.primary + '20', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1, borderColor: brandColors.primary,
  },
  activeBadgeText: { color: brandColors.primary, fontSize: 12, fontWeight: '700' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 8 },
  emptyIcon: { fontSize: 48, marginBottom: 8 },
  emptyTitle: { color: brandColors.onSurface, fontSize: 18, fontWeight: '700' },
  emptySub: {
    color: brandColors.onSurface, opacity: 0.5, fontSize: 14,
    textAlign: 'center', paddingHorizontal: 40,
  },
  discoverBtn: {
    marginTop: 16, backgroundColor: brandColors.primary,
    borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12,
  },
  discoverBtnText: { color: '#000', fontWeight: '800', fontSize: 15 },
  list: { padding: 20, gap: 12, paddingBottom: 100 },
  card: {
    backgroundColor: brandColors.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: brandColors.outline,
    flexDirection: 'row', alignItems: 'center',
  },
  cardLeft: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  cardGym: { color: brandColors.onBackground, fontWeight: '700', fontSize: 15 },
  cardPass: { color: brandColors.onSurface, opacity: 0.6, fontSize: 13, marginTop: 2 },
  cardDate: { color: brandColors.onSurface, opacity: 0.4, fontSize: 12, marginTop: 4 },
  cardRight: { alignItems: 'flex-end', gap: 4 },
  cardAmount: { color: brandColors.onBackground, fontWeight: '800', fontSize: 17 },
  cardStatus: { fontSize: 12, fontWeight: '600' },
  viewQr: { color: brandColors.primary, fontSize: 12, fontWeight: '700' },
  removeHint: { color: brandColors.onSurface, opacity: 0.3, fontSize: 11, fontWeight: '600' },
});
