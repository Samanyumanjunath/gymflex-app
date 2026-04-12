import { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, StatusBar, Alert } from 'react-native';
import { Text, ActivityIndicator } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useGymsStore } from '@/store/gyms';
import { useBookingsStore } from '@/store/bookings';
import { supabase } from '@/api/supabase';
import { brandColors } from '@/config/theme';
import { MOCK_PASSES } from '@/config/mock-data';

// react-native-razorpay requires a custom dev client (not Expo Go)
// eslint-disable-next-line @typescript-eslint/no-var-requires
const RazorpayCheckout = require('react-native-razorpay').default;

const PROFILE_KEY = '@gymflex_user_cache';

type PaymentState = 'idle' | 'processing' | 'success' | 'error';

export default function CheckoutScreen() {
  const { gymId, passId } = useLocalSearchParams<{ gymId: string; passId: string }>();
  const getGymById = useGymsStore((s) => s.getGymById);
  const { saveVerifiedBooking } = useBookingsStore();

  const gym = getGymById(gymId);
  const pass = MOCK_PASSES.find((p) => p.id === passId) ?? MOCK_PASSES[0];

  const [paymentState, setPaymentState] = useState<PaymentState>('idle');
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (paymentState === 'success' && bookingId) {
      const timer = setTimeout(() => {
        router.replace({
          pathname: '/(consumer)/qr-pass/[bookingId]',
          params: { bookingId },
        });
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, [paymentState, bookingId]);

  const handlePay = async () => {
    if (!gym) return;
    setPaymentState('processing');
    setErrorMsg('');

    try {
      // Get user profile for prefill
      let userName = 'Guest';
      let userPhone = '';
      try {
        const raw = await AsyncStorage.getItem(PROFILE_KEY);
        if (raw) {
          const u = JSON.parse(raw);
          userName = u.name ?? 'Guest';
          userPhone = u.phone ?? '';
        }
      } catch {}

      // Generate a unique booking ID used as the Razorpay receipt
      const newBookingId = `booking-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const bookedAt = new Date().toISOString();
      const expiresAt = new Date(Date.now() + pass.validity_hours * 60 * 60 * 1000).toISOString();

      // ── Step 1: Create Razorpay order via Edge Function ────────────────────
      const { data: orderData, error: orderError } = await supabase.functions.invoke('create-order', {
        body: { amount: pass.price, receipt: newBookingId },
      });

      if (orderError || !orderData?.orderId) {
        throw new Error(orderData?.error ?? orderError?.message ?? 'Failed to create order');
      }

      // ── Step 2: Open Razorpay payment sheet ────────────────────────────────
      const razorpayResponse = await RazorpayCheckout.open({
        name: 'GymFlex',
        description: `${pass.name} @ ${gym.name}`,
        currency: 'INR',
        key: orderData.keyId,
        amount: orderData.amount,   // already in paise
        order_id: orderData.orderId,
        prefill: {
          contact: userPhone.replace('+91', ''),
          name: userName,
          email: '',
        },
        theme: { color: brandColors.secondary },
        modal: { backdropclose: false },
      });

      // razorpayResponse: { razorpay_payment_id, razorpay_order_id, razorpay_signature }

      // ── Step 3: Verify payment + get secure QR token via Edge Function ─────
      const { data: verifyData, error: verifyError } = await supabase.functions.invoke('verify-payment', {
        body: {
          razorpayOrderId: razorpayResponse.razorpay_order_id,
          razorpayPaymentId: razorpayResponse.razorpay_payment_id,
          razorpaySignature: razorpayResponse.razorpay_signature,
          bookingId: newBookingId,
          gymId: gym.id,
          passType: pass.type,
          passName: pass.name ?? pass.type,
          amount: pass.price,
          userPhone,
          userName,
          expiresAt,
        },
      });

      if (verifyError || !verifyData?.success) {
        throw new Error(verifyData?.error ?? verifyError?.message ?? 'Payment verification failed');
      }

      // ── Step 4: Save booking locally (Supabase write done by Edge Function) ─
      await saveVerifiedBooking({
        id: newBookingId,
        gym,
        pass,
        qrToken: verifyData.qrToken,
        razorpayOrderId: razorpayResponse.razorpay_order_id,
        razorpayPaymentId: razorpayResponse.razorpay_payment_id,
        expiresAt,
        bookedAt,
      });

      setBookingId(newBookingId);
      setPaymentState('success');
    } catch (err: any) {
      // Razorpay SDK throws { code, description } for user cancellation (code 0)
      if (err?.code === 0 || err?.description?.includes('cancel')) {
        setPaymentState('idle');
        return;
      }
      console.error('[checkout] payment error:', err);
      setErrorMsg(err?.description ?? err?.message ?? 'Payment failed. Please try again.');
      setPaymentState('error');
    }
  };

  if (!gym) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: brandColors.onSurface }}>Gym not found</Text>
      </View>
    );
  }

  if (paymentState === 'success') {
    return (
      <View style={[styles.container, styles.successScreen]}>
        <Text style={styles.successIcon}>✅</Text>
        <Text variant="headlineSmall" style={styles.successTitle}>Payment Successful!</Text>
        <Text style={styles.successSub}>Generating your QR pass...</Text>
        <ActivityIndicator color={brandColors.primary} style={{ marginTop: 16 }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text variant="headlineSmall" style={styles.title}>Checkout</Text>
      </View>

      {/* Order summary */}
      <View style={styles.card}>
        <Text variant="titleMedium" style={styles.cardTitle}>Order Summary</Text>

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Gym</Text>
          <Text style={styles.rowValue}>{gym.name}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Pass</Text>
          <Text style={styles.rowValue}>{pass.name}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Validity</Text>
          <Text style={styles.rowValue}>
            {pass.type === '5visit' ? '5 visits / 30 days' : `${pass.validity_hours} hours`}
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.rowLabel}>Subtotal</Text>
          <Text style={styles.rowValue}>₹{pass.price}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.rowLabel}>Platform fee</Text>
          <Text style={styles.rowValue}>₹0</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>₹{pass.price}</Text>
        </View>
      </View>

      {/* Error state */}
      {paymentState === 'error' && errorMsg ? (
        <View style={styles.errorBadge}>
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {/* Payment methods hint */}
      <View style={styles.paymentMethods}>
        <Text style={styles.pmLabel}>Pay via</Text>
        <View style={styles.pmRow}>
          {['UPI', 'Card', 'Net Banking', 'Wallet'].map((m) => (
            <View key={m} style={styles.pmChip}>
              <Text style={styles.pmText}>{m}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Pay button */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.payBtn, paymentState === 'processing' && styles.payBtnLoading]}
          onPress={paymentState === 'error' ? () => setPaymentState('idle') : handlePay}
          disabled={paymentState === 'processing'}
        >
          {paymentState === 'processing' ? (
            <View style={styles.processingRow}>
              <ActivityIndicator color="#000" size="small" />
              <Text style={styles.payBtnText}>Processing...</Text>
            </View>
          ) : paymentState === 'error' ? (
            <Text style={styles.payBtnText}>Try Again</Text>
          ) : (
            <Text style={styles.payBtnText}>Pay ₹{pass.price}</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 20 },
  backBtn: { marginBottom: 12 },
  backBtnText: { color: brandColors.primary, fontSize: 16, fontWeight: '700' },
  title: { color: brandColors.onBackground, fontWeight: '800' },
  card: {
    marginHorizontal: 20, backgroundColor: brandColors.surface,
    borderRadius: 16, padding: 20, borderWidth: 1, borderColor: brandColors.outline,
    gap: 12,
  },
  cardTitle: { color: brandColors.onBackground, fontWeight: '700', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowLabel: { color: brandColors.onSurface, opacity: 0.6, fontSize: 14 },
  rowValue: { color: brandColors.onSurface, fontSize: 14, fontWeight: '600' },
  divider: { height: 1, backgroundColor: brandColors.outline },
  totalLabel: { color: brandColors.onBackground, fontSize: 16, fontWeight: '700' },
  totalValue: { color: brandColors.primary, fontSize: 22, fontWeight: '900' },
  errorBadge: {
    marginHorizontal: 20, marginTop: 12,
    backgroundColor: '#FF525218',
    borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12,
    borderWidth: 1, borderColor: '#FF525240',
  },
  errorText: { color: '#FF5252', fontSize: 12, fontWeight: '600', textAlign: 'center' },
  paymentMethods: { paddingHorizontal: 20, marginTop: 20 },
  pmLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 12, marginBottom: 8 },
  pmRow: { flexDirection: 'row', gap: 8 },
  pmChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8,
    backgroundColor: brandColors.surface, borderWidth: 1, borderColor: brandColors.outline,
  },
  pmText: { color: brandColors.onSurface, fontSize: 12, fontWeight: '600' },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    padding: 20, paddingBottom: 36,
    backgroundColor: brandColors.background,
    borderTopWidth: 1, borderTopColor: brandColors.outline,
  },
  payBtn: {
    backgroundColor: brandColors.primary, borderRadius: 14,
    paddingVertical: 16, alignItems: 'center',
  },
  payBtnLoading: { opacity: 0.8 },
  processingRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  payBtnText: { color: '#000', fontSize: 17, fontWeight: '900' },
  successScreen: { justifyContent: 'center', alignItems: 'center', gap: 12 },
  successIcon: { fontSize: 72 },
  successTitle: { color: brandColors.onBackground, fontWeight: '800' },
  successSub: { color: brandColors.onSurface, opacity: 0.6 },
});
