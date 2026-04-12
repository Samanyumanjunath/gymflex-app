import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Dimensions,
  FlatList, Animated, StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { useAuthStore } from '@/store/auth';
import { brandColors } from '@/config/theme';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    icon: '🏋️',
    title: 'Drop in. Train hard.',
    subtitle:
      'Browse gyms near you and book a day pass in under 60 seconds. No membership. No commitment.',
    accent: brandColors.primary,
  },
  {
    id: '2',
    icon: '📱',
    title: 'Your QR is your key.',
    subtitle:
      'After booking, you get a QR code. Show it at the gym entrance — the partner scans it and you\'re in.',
    accent: brandColors.secondary,
  },
  {
    id: '3',
    icon: '💪',
    title: 'Gyms across your city.',
    subtitle:
      'Find independent gyms near you — pick the one closest to wherever you are today.',
    accent: '#7B61FF',
  },
];

export default function OnboardingScreen() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const setHasOnboarded = useAuthStore((s) => s.setHasOnboarded);

  const handleNext = () => {
    if (currentIdx < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIdx + 1, animated: true });
      setCurrentIdx((i) => i + 1);
    } else {
      finish();
    }
  };

  const finish = () => {
    // Update store synchronously so index.tsx sees the new value immediately
    setHasOnboarded(true);
    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Skip */}
      <TouchableOpacity style={styles.skipBtn} onPress={finish}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      {/* Slides */}
      <Animated.FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        scrollEnabled={false}
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false }
        )}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <View style={[styles.iconRing, { borderColor: item.accent + '50', backgroundColor: item.accent + '15' }]}>
              <Text style={styles.icon}>{item.icon}</Text>
            </View>
            <Text style={[styles.slideTitle, { color: item.accent }]}>{item.title}</Text>
            <Text style={styles.slideSubtitle}>{item.subtitle}</Text>
          </View>
        )}
      />

      {/* Dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => {
          const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
          const dotWidth = scrollX.interpolate({
            inputRange, outputRange: [8, 24, 8], extrapolate: 'clamp',
          });
          const opacity = scrollX.interpolate({
            inputRange, outputRange: [0.4, 1, 0.4], extrapolate: 'clamp',
          });
          return (
            <Animated.View
              key={i}
              style={[styles.dot, { width: dotWidth, opacity, backgroundColor: SLIDES[currentIdx].accent }]}
            />
          );
        })}
      </View>

      {/* CTA */}
      <View style={styles.bottomSection}>
        <TouchableOpacity
          style={[styles.nextBtn, { backgroundColor: SLIDES[currentIdx].accent }]}
          onPress={handleNext}
          activeOpacity={0.88}
        >
          <Text style={styles.nextBtnText}>
            {currentIdx < SLIDES.length - 1 ? 'Next' : 'Find a Gym'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  skipBtn: {
    position: 'absolute', top: 56, right: 24, zIndex: 10,
  },
  skipText: { color: brandColors.onSurface, opacity: 0.5, fontSize: 15, fontWeight: '600' },
  slide: {
    width,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    gap: 24,
    paddingBottom: 100,
  },
  iconRing: {
    width: 140, height: 140, borderRadius: 70,
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  icon: { fontSize: 64 },
  slideTitle: {
    fontSize: 28, fontWeight: '900', textAlign: 'center', lineHeight: 34,
  },
  slideSubtitle: {
    color: brandColors.onSurface, opacity: 0.65,
    fontSize: 16, textAlign: 'center', lineHeight: 26,
  },
  dots: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 6, marginBottom: 32,
  },
  dot: {
    height: 8, borderRadius: 4,
  },
  bottomSection: {
    paddingHorizontal: 24, paddingBottom: 52,
  },
  nextBtn: {
    borderRadius: 16, paddingVertical: 18, alignItems: 'center',
  },
  nextBtnText: { color: '#000', fontSize: 17, fontWeight: '900' },
});
