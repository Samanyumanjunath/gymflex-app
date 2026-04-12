import { Redirect } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

export default function Index() {
  const { session, user, isInitialized } = useAuthStore();

  if (!isInitialized) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: brandColors.background }}>
        <ActivityIndicator size="large" color={brandColors.primary} />
      </View>
    );
  }

  // No session → login
  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  // Session but no profile → profile setup
  if (!user) {
    return <Redirect href="/(auth)/profile-setup" />;
  }

  // Route based on role
  switch (user.role) {
    case 'admin':
      return <Redirect href="/(admin)/dashboard" />;
    case 'partner':
      return <Redirect href="/(gym-partner)/dashboard" />;
    default:
      return <Redirect href="/(consumer)/home" />;
  }
}
