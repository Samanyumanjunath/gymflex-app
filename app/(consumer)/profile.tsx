import { View, StyleSheet } from 'react-native';
import { Text, Button, Divider, List } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore();

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text variant="headlineMedium" style={styles.avatarText}>
            {user?.name?.[0]?.toUpperCase() ?? '?'}
          </Text>
        </View>
        <Text variant="titleLarge" style={styles.name}>{user?.name ?? '—'}</Text>
        <Text variant="bodyMedium" style={styles.phone}>{user?.phone ?? '—'}</Text>
        <Text variant="bodySmall" style={styles.city}>{user?.city ?? '—'}</Text>
      </View>

      <Divider style={styles.divider} />

      <List.Section>
        <List.Item
          title="City"
          description={user?.city}
          titleStyle={styles.listTitle}
          descriptionStyle={styles.listDescription}
          left={() => <List.Icon icon="map-marker" color={brandColors.primary} />}
        />
        <List.Item
          title="Member since"
          description={
            user?.created_at
              ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
              : '—'
          }
          titleStyle={styles.listTitle}
          descriptionStyle={styles.listDescription}
          left={() => <List.Icon icon="calendar" color={brandColors.primary} />}
        />
      </List.Section>

      <Divider style={styles.divider} />

      <View style={styles.footer}>
        <Button
          mode="outlined"
          onPress={handleSignOut}
          style={styles.signOutButton}
          textColor="#FF5252"
          contentStyle={styles.buttonContent}
        >
          Sign Out
        </Button>

        <Text variant="bodySmall" style={styles.version}>
          GymFlex v1.0.0
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: brandColors.background,
  },
  header: {
    alignItems: 'center',
    paddingTop: 64,
    paddingBottom: 24,
    paddingHorizontal: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: brandColors.primary + '30',
    borderWidth: 2,
    borderColor: brandColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    color: brandColors.primary,
    fontWeight: '800',
  },
  name: {
    color: brandColors.onBackground,
    fontWeight: '700',
    marginBottom: 4,
  },
  phone: {
    color: brandColors.onSurface,
    opacity: 0.6,
  },
  city: {
    color: brandColors.primary,
    marginTop: 4,
  },
  divider: {
    backgroundColor: brandColors.outline,
    marginVertical: 8,
  },
  listTitle: {
    color: brandColors.onSurface,
  },
  listDescription: {
    color: brandColors.onSurface,
    opacity: 0.6,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 24,
    gap: 16,
  },
  signOutButton: {
    borderColor: '#FF5252',
    borderRadius: 8,
  },
  buttonContent: {
    height: 48,
  },
  version: {
    textAlign: 'center',
    color: brandColors.onSurface,
    opacity: 0.3,
  },
});
