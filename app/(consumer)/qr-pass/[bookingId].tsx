import { useEffect, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { Text } from 'react-native-paper';
import QRCode from 'react-native-qrcode-svg';
import { router, useLocalSearchParams } from 'expo-router';
import { useBookingsStore } from '@/store/bookings';
import { brandColors } from '@/config/theme';

function useCountdown(expiresAt: string) {
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    const tick = () => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff <= 0) { setTimeLeft('Expired'); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  return timeLeft;
}

export default function QrPassScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const getBookingById = useBookingsStore((s) => s.getBookingById);
  const booking = getBookingById(bookingId);
  const timeLeft = useCountdown(booking?.expiresAt ?? new Date().toISOString());

  if (!booking) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: brandColors.onSurface }}>Pass not found</Text>
      </View>
    );
  }

  const isExpired = booking.status === 'expired' || timeLeft === 'Expired';
  const isUsed = booking.status === 'used';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.replace('/(consumer)/home')} style={styles.doneBtn}>
          <Text style={styles.doneBtnText}>Done ✓</Text>
        </TouchableOpacity>
        <Text variant="headlineSmall" style={styles.title}>Your Pass</Text>
        <Text style={styles.subtitle}>Show this QR at the gym entrance</Text>
      </View>

      {/* QR Card */}
      <View style={styles.qrCard}>
        {/* Gym info */}
        <View style={styles.qrCardHeader}>
          <View style={styles.gymDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.qrGymName}>{booking.gymName}</Text>
            <Text style={styles.qrPassType}>{booking.passName}</Text>
          </View>
          <View style={[
            styles.statusBadge,
            isExpired && styles.statusExpired,
            isUsed && styles.statusUsed,
          ]}>
            <Text style={[
              styles.statusText,
              isExpired && styles.statusTextExpired,
              isUsed && styles.statusTextUsed,
            ]}>
              {isUsed ? 'Used' : isExpired ? 'Expired' : '● Active'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* QR Code */}
        <View style={styles.qrWrapper}>
          {isExpired || isUsed ? (
            <View style={styles.qrOverlay}>
              <Text style={styles.qrOverlayText}>{isUsed ? '✓ USED' : '✗ EXPIRED'}</Text>
            </View>
          ) : (
            <QRCode
              value={booking.qrToken}
              size={200}
              backgroundColor="#fff"
              color="#000"
              quietZone={12}
            />
          )}
        </View>

        <View style={styles.divider} />

        {/* Timer & details */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Expires in</Text>
            <Text style={[styles.metaValue, isExpired && styles.metaExpired]}>
              {timeLeft}
            </Text>
          </View>
          <View style={styles.metaSep} />
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Amount paid</Text>
            <Text style={styles.metaValue}>₹{booking.amount}</Text>
          </View>
          <View style={styles.metaSep} />
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Booking ID</Text>
            <Text style={styles.metaValue} numberOfLines={1}>
              {booking.id.slice(-6).toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      {/* Hint */}
      <Text style={styles.hint}>
        Keep this screen open at the gym entrance.{'\n'}
        The QR is valid for {booking.passName.toLowerCase()}.
      </Text>

      {/* View all passes */}
      <TouchableOpacity
        style={styles.viewAllBtn}
        onPress={() => router.replace('/(consumer)/history')}
      >
        <Text style={styles.viewAllText}>View all my passes</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: {
    paddingTop: 56, paddingHorizontal: 20, paddingBottom: 24,
  },
  doneBtn: { marginBottom: 16 },
  doneBtnText: { color: brandColors.primary, fontSize: 16, fontWeight: '700' },
  title: { color: brandColors.onBackground, fontWeight: '800' },
  subtitle: { color: brandColors.onSurface, opacity: 0.5, marginTop: 4, fontSize: 14 },
  qrCard: {
    marginHorizontal: 20,
    backgroundColor: brandColors.surface,
    borderRadius: 24, overflow: 'hidden',
    borderWidth: 1, borderColor: brandColors.outline,
  },
  qrCardHeader: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 20,
  },
  gymDot: {
    width: 10, height: 10, borderRadius: 5,
    backgroundColor: brandColors.primary,
  },
  qrGymName: { color: brandColors.onBackground, fontWeight: '800', fontSize: 16 },
  qrPassType: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, marginTop: 2 },
  statusBadge: {
    backgroundColor: brandColors.primary + '20', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 4,
    borderWidth: 1, borderColor: brandColors.primary + '50',
  },
  statusExpired: { backgroundColor: '#ff525220', borderColor: '#ff525250' },
  statusUsed: { backgroundColor: '#ffffff15', borderColor: '#ffffff30' },
  statusText: { color: brandColors.primary, fontSize: 12, fontWeight: '700' },
  statusTextExpired: { color: '#ff5252' },
  statusTextUsed: { color: brandColors.onSurface },
  divider: { height: 1, backgroundColor: brandColors.outline },
  qrWrapper: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 28, backgroundColor: '#fff',
    minHeight: 224,
  },
  qrOverlay: {
    width: 200, height: 200,
    backgroundColor: '#f5f5f5',
    alignItems: 'center', justifyContent: 'center',
    borderRadius: 4,
  },
  qrOverlayText: { fontSize: 22, fontWeight: '900', color: '#999' },
  metaRow: {
    flexDirection: 'row', padding: 20, gap: 4,
  },
  metaItem: { flex: 1, alignItems: 'center' },
  metaSep: { width: 1, backgroundColor: brandColors.outline },
  metaLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 11, marginBottom: 4 },
  metaValue: { color: brandColors.onSurface, fontWeight: '700', fontSize: 13 },
  metaExpired: { color: '#ff5252' },
  hint: {
    textAlign: 'center', color: brandColors.onSurface, opacity: 0.4,
    fontSize: 13, marginTop: 20, paddingHorizontal: 40, lineHeight: 20,
  },
  viewAllBtn: { alignItems: 'center', marginTop: 20 },
  viewAllText: { color: brandColors.primary, fontSize: 14, fontWeight: '700' },
});
