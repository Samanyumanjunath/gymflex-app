import { Tabs, Redirect } from 'expo-router';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

/* ── The 3 tabs we actually show ── */
type IoniconName = React.ComponentProps<typeof Ionicons>['name'];
const TABS: { route: string; label: string; icon: IoniconName }[] = [
  { route: 'home', label: 'DISCOVER', icon: 'flash-outline' },
  { route: 'history', label: 'MY PASSES', icon: 'ticket-outline' },
  { route: 'profile', label: 'PROFILE', icon: 'person-outline' },
];

/* ── Custom tab bar ── */
function GymFlexTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const currentRoute = state.routes[state.index]?.name;

  // Hide the bar entirely on flow screens (checkout, gym-detail, qr-pass)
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
                size={20}
                color={focused ? '#000' : '#777'}
              />
            </View>
            <Text style={[bar.label, focused && bar.labelActive]}>
              {tab.label}
            </Text>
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
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  pill: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: {
    backgroundColor: brandColors.primary,
  },
  label: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: '#777',
  },
  labelActive: {
    color: brandColors.primary,
  },
});

/* ── Layout ── */
export default function ConsumerLayout() {
  const { session, user, isInitialized } = useAuthStore();

  if (!isInitialized) return null;
  if (!session) return <Redirect href="/(auth)/login" />;
  if (!user) return <Redirect href="/(auth)/profile-setup" />;

  return (
    <Tabs
      tabBar={(props) => <GymFlexTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="checkout" />
      <Tabs.Screen name="gym-detail/[id]" />
      <Tabs.Screen name="qr-pass/[bookingId]" />
    </Tabs>
  );
}
