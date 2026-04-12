import { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, TextInput as RNTextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, Button, HelperText, TouchableRipple } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

const OTP_LENGTH = 6;

export default function OtpScreen() {
  const { phone } = useLocalSearchParams<{ phone: string }>();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(30);
  const inputRef = useRef<RNTextInput>(null);
  const { verifyOtp, signInWithOtp, isLoading } = useAuthStore();

  // Countdown for resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const handleVerify = async () => {
    setError('');
    if (otp.length !== OTP_LENGTH) {
      setError('Enter the 6-digit code');
      return;
    }

    const { error: apiError } = await verifyOtp(phone, otp);
    if (apiError) {
      setError(apiError);
      return;
    }

    // Navigate to profile setup or home (index will redirect based on session + user)
    router.replace('/');
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setError('');
    setOtp('');
    const { error: apiError } = await signInWithOtp(phone);
    if (apiError) {
      setError(apiError);
    } else {
      setResendCooldown(30);
    }
  };

  // Render OTP digit boxes
  const renderDigitBoxes = () => {
    return Array.from({ length: OTP_LENGTH }).map((_, i) => {
      const digit = otp[i] ?? '';
      const isActive = otp.length === i;
      return (
        <TouchableRipple
          key={i}
          onPress={() => inputRef.current?.focus()}
          style={[
            styles.digitBox,
            isActive && styles.digitBoxActive,
            digit && styles.digitBoxFilled,
          ]}
          rippleColor={brandColors.primary + '40'}
        >
          <Text style={styles.digitText}>{digit}</Text>
        </TouchableRipple>
      );
    });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            Verify your number
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            We sent a 6-digit code to{'\n'}
            <Text style={styles.phone}>{phone}</Text>
          </Text>
        </View>

        {/* Hidden real input */}
        <RNTextInput
          ref={inputRef}
          value={otp}
          onChangeText={(text) => setOtp(text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH))}
          keyboardType="number-pad"
          maxLength={OTP_LENGTH}
          autoFocus
          style={styles.hiddenInput}
          caretHidden
        />

        {/* Visual digit boxes */}
        <TouchableRipple onPress={() => inputRef.current?.focus()} rippleColor="transparent" style={styles.digitRow}>
          <View style={styles.digitRow}>
            {renderDigitBoxes()}
          </View>
        </TouchableRipple>

        <HelperText type="error" visible={!!error} style={styles.errorText}>
          {error}
        </HelperText>

        <Button
          mode="contained"
          onPress={handleVerify}
          loading={isLoading}
          disabled={isLoading || otp.length !== OTP_LENGTH}
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
        >
          Verify & Continue
        </Button>

        <View style={styles.resendRow}>
          <Text variant="bodyMedium" style={styles.resendText}>
            Didn't receive the code?{' '}
          </Text>
          <TouchableRipple onPress={handleResend} disabled={resendCooldown > 0} rippleColor="transparent">
            <Text
              variant="bodyMedium"
              style={[styles.resendLink, resendCooldown > 0 && styles.resendDisabled]}
            >
              {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend'}
            </Text>
          </TouchableRipple>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brandColors.background,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    gap: 16,
  },
  header: {
    marginBottom: 8,
  },
  title: {
    color: brandColors.onBackground,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: brandColors.onSurface,
    opacity: 0.7,
    lineHeight: 24,
  },
  phone: {
    color: brandColors.primary,
    fontWeight: '600',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  digitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  digitBox: {
    flex: 1,
    height: 56,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: brandColors.outline,
    backgroundColor: brandColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitBoxActive: {
    borderColor: brandColors.primary,
  },
  digitBoxFilled: {
    borderColor: brandColors.primary,
    backgroundColor: brandColors.primary + '15',
  },
  digitText: {
    fontSize: 24,
    fontWeight: '700',
    color: brandColors.onSurface,
  },
  errorText: {
    textAlign: 'center',
  },
  button: {
    borderRadius: 8,
  },
  buttonContent: {
    height: 52,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resendText: {
    color: brandColors.onSurface,
    opacity: 0.6,
  },
  resendLink: {
    color: brandColors.primary,
    fontWeight: '600',
  },
  resendDisabled: {
    color: brandColors.onSurface,
    opacity: 0.4,
  },
});
