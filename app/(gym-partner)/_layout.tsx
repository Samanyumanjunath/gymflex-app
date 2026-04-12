import { useEffect } from 'react';
import { Tabs, Redirect } from 'expo-router';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '@/store/auth';
import { usePartnerStore } from '@/store/partner';
import { useAdminStore } from '@/store/admin';
import { brandColors } from '@/config/theme';

/* ── Custom tab bar (same pattern as consumer) ── */
type IoniconName = React.ComponentProps<typeof Ionicons>['name'];
const TABS: { route: string; label: string; icon: IoniconName }[] = [
  { route: 'dashboard', label: 'DASHBOARD', icon: 'grid-outline' },
  { route: 'bookings', label: 'BOOKINGS', icon: 'receipt-outline' },
  { route: 'availability', label: 'SLOTS', icon: 'calendar-outline' },
  { route: 'payouts', label: 'PAYOUTS', icon: 'wallet-outline' },
];

function PartnerTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const currentRoute = state.routes[state.index]?.name;
  if (!TABS.some((t) => t.route === currentRoute)) return null;

  return (
    <View style={[bar.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((tab) => {
        const idx = state.routes.findIndex((r) => r.name === tab.route);
        if (idx === -1) return null;
        const focused = state.index === idx;
        return (
          <TouchableOpacity
            key={tab.route}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            activeOpacity={0.7}
            style={bar.item}
            onPress={() => {
              const event = navigation.emit({
                type: 'tabPress',
                target: state.routes[idx].key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(state.routes[idx].name);
              }
            }}
          >
            <View style={[bar.pill, focused && bar.pillActive]}>
              <Ionicons
                name={tab.icon}
                size={19}
                color={focused ? '#000' : '#777'}
              />
            </View>
            <Text style={[bar.label, focused && bar.labelActive]}>{tab.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const bar = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#111111',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#2A2A2A',
    paddingTop: 10,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  pill: {
    width: 48, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  pillActive: { backgroundColor: brandColors.secondary },
  label: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, color: '#777' },
  labelActive: { color: brandColors.secondary },
});

/* ── Layout ── */
export default function GymPartnerLayout() {
  const { session, user, isInitialized: authReady } = useAuthStore();
  const { initialize: initPartner } = usePartnerStore();
  const { initialize: initAdmin } = useAdminStore();

  useEffect(() => {
    initPartner();
    initAdmin();
  }, []);

  if (!authReady) return null;
  if (!session) return <Redirect href="/(auth)/login" />;
  if (!user) return <Redirect href="/(auth)/profile-setup" />;
  if (user.role !== 'partner') return <Redirect href="/(consumer)/home" />;

  return (
    <Tabs
      tabBar={(props) => <PartnerTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="dashboard" />
      <Tabs.Screen name="bookings" />
      <Tabs.Screen name="availability" />
      <Tabs.Screen name="payouts" />
      <Tabs.Screen name="onboarding" />
      <Tabs.Screen name="qr-scanner" />
    </Tabs>
  );
}
