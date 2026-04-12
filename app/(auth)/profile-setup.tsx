import { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Text, TextInput, Button, HelperText, Chip } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

const LAUNCH_CITIES = ['Bengaluru', 'Chennai', 'Coimbatore', 'Mysore'];

export default function ProfileSetupScreen() {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const { createProfile, isLoading } = useAuthStore();

  const handleContinue = async () => {
    setError('');

    if (!name.trim()) {
      setError('Please enter your name');
      return;
    }
    if (!city) {
      setError('Please select your city');
      return;
    }

    const { error: apiError } = await createProfile(name.trim(), city);
    if (apiError) {
      setError(apiError);
      return;
    }

    // Route to the correct home based on role (index.tsx handles this)
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text variant="headlineMedium" style={styles.title}>
            Set up your profile
          </Text>
          <Text variant="bodyMedium" style={styles.subtitle}>
            Just a few details to get you started
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            mode="outlined"
            label="Your name"
            value={name}
            onChangeText={setName}
            style={styles.input}
            outlineColor={brandColors.outline}
            activeOutlineColor={brandColors.primary}
            textColor={brandColors.onSurface}
            theme={{ colors: { background: brandColors.surface } }}
            autoFocus
          />

          <Text variant="bodyMedium" style={styles.cityLabel}>
            Select your city
          </Text>
          <View style={styles.chipRow}>
            {LAUNCH_CITIES.map((c) => (
              <Chip
                key={c}
                selected={city === c}
                onPress={() => setCity(c)}
                style={[styles.chip, city === c && styles.chipSelected]}
                textStyle={[styles.chipText, city === c && styles.chipTextSelected]}
                selectedColor={brandColors.primary}
              >
                {c}
              </Chip>
            ))}
          </View>

          <HelperText type="error" visible={!!error}>
            {error}
          </HelperText>

          <Button
            mode="contained"
            onPress={handleContinue}
            loading={isLoading}
            disabled={isLoading}
            style={styles.button}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
          >
            Let's Go
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brandColors.background,
  },
  inner: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
    justifyContent: 'center',
    gap: 16,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    color: brandColors.onBackground,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: brandColors.onSurface,
    opacity: 0.6,
  },
  form: {
    gap: 12,
  },
  input: {
    backgroundColor: brandColors.surface,
  },
  cityLabel: {
    color: brandColors.onSurface,
    opacity: 0.8,
    marginTop: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: brandColors.surface,
    borderColor: brandColors.outline,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: brandColors.primary + '20',
    borderColor: brandColors.primary,
  },
  chipText: {
    color: brandColors.onSurface,
  },
  chipTextSelected: {
    color: brandColors.primary,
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
});
