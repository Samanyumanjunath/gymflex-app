import { Stack, Redirect } from 'expo-router';
import { useAuthStore } from '@/store/auth';

export default function AdminLayout() {
  const { session, user, isInitialized } = useAuthStore();

  if (!isInitialized) return null;
  if (!session) return <Redirect href="/(auth)/login" />;
  if (!user) return <Redirect href="/(auth)/profile-setup" />;
  if (user.role !== 'admin') return <Redirect href="/(consumer)/home" />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="onboard-gym" />
    </Stack>
  );
}
