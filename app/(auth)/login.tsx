import { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, Text as RNText } from 'react-native';
import { Text, TextInput, Button, HelperText } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

export default function LoginScreen() {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const { signInWithOtp, isLoading } = useAuthStore();

  const handleSendOtp = async () => {
    setError('');
    const digits = phone.replace(/\D/g, '');
    if (digits.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }

    const intlPhone = `+91${digits}`;
    const { error: apiError } = await signInWithOtp(intlPhone);
    if (apiError) {
      setError(apiError);
      return;
    }

    router.replace({ pathname: '/(auth)/otp', params: { phone: intlPhone } });
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        {/* Logo / Brand */}
        <View style={styles.header}>
          <Text variant="displaySmall" style={styles.logo}>GymFlex</Text>
          <Text variant="bodyLarge" style={styles.tagline}>
            Pay per visit. No contracts.
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <Text variant="headlineSmall" style={styles.title}>
            Enter your mobile number
          </Text>

          <View style={styles.phoneRow}>
            <View style={styles.countryCode}>
              <RNText style={styles.countryCodeText}>+91</RNText>
            </View>
            <TextInput
              mode="outlined"
              label="Mobile number"
              value={phone}
              onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 10))}
              keyboardType="number-pad"
              maxLength={10}
              style={styles.phoneInput}
              outlineColor={brandColors.outline}
              activeOutlineColor={brandColors.primary}
              textColor={brandColors.onSurface}
              theme={{ colors: { background: brandColors.surface } }}
              autoFocus
            />
          </View>

          <HelperText type="error" visible={!!error}>
            {error}
          </HelperText>

          <Button
            mode="contained"
            onPress={handleSendOtp}
            loading={isLoading}
            disabled={isLoading || phone.replace(/\D/g, '').length !== 10}
            style={styles.button}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
          >
            Send OTP
          </Button>
        </View>

        <Text variant="bodySmall" style={styles.terms}>
          By continuing, you agree to our Terms & Privacy Policy
        </Text>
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
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    color: brandColors.primary,
    fontWeight: '800',
    letterSpacing: 2,
  },
  tagline: {
    color: brandColors.onSurface,
    opacity: 0.7,
    marginTop: 8,
  },
  form: {
    gap: 8,
  },
  title: {
    color: brandColors.onBackground,
    fontWeight: '700',
    marginBottom: 4,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  countryCode: {
    height: 56,
    paddingHorizontal: 14,
    backgroundColor: brandColors.surface,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: brandColors.outline,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  countryCodeText: {
    color: brandColors.onSurface,
    fontSize: 16,
    fontWeight: '600',
  },
  phoneInput: {
    flex: 1,
    backgroundColor: brandColors.surface,
  },
  button: {
    marginTop: 8,
    borderRadius: 8,
  },
  buttonContent: {
    height: 52,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  terms: {
    textAlign: 'center',
    color: brandColors.onSurface,
    opacity: 0.4,
    marginTop: 32,
  },
});
