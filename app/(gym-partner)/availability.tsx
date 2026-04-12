import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  StatusBar, ActivityIndicator,
} from 'react-native';
import { usePartnerStore } from '@/store/partner';
import { supabase } from '@/api/supabase';
import { brandColors } from '@/config/theme';

const HOURS = Array.from({ length: 17 }, (_, i) => i + 6); // 6 AM – 10 PM

function formatHour(h: number): string {
  const suffix = h < 12 ? 'AM' : 'PM';
  const display = h <= 12 ? h : h - 12;
  return `${display}:00 ${suffix}`;
}

function toISODate(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().split('T')[0];
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getWeekDays() {
  const today = new Date();
  const mondayOffset = today.getDay() === 0 ? -6 : 1 - today.getDay();
  return Array.from({ length: 7 }, (_, i) => {
    const offset = mondayOffset + i;
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    const label = offset === 0 ? 'Today' : offset === 1 ? 'Tmrw' : DAY_NAMES[d.getDay()];
    return {
      label,
      offset,
      dateStr: d.toDateString(),
      isoDate: toISODate(offset),
    };
  });
}

const DAYS = getWeekDays();
const TODAY_IDX = DAYS.findIndex((d) => d.offset === 0);

type Slot = {
  hour: number;
  label: string;
  maxCapacity: number;
  booked: number;
  enabled: boolean;
};

function buildDefaultGrid(capacity: number): Slot[][] {
  return DAYS.map(() =>
    HOURS.map((h) => ({
      hour: h,
      label: formatHour(h),
      maxCapacity: capacity,
      booked: Math.floor(Math.random() * capacity * 0.6),
      enabled: true,
    }))
  );
}

export default function AvailabilityScreen() {
  const { gymProfile } = usePartnerStore();
  const capacity = gymProfile?.capacity ?? 50;
  const gymId = gymProfile?.gymId;

  const [selectedDay, setSelectedDay] = useState(TODAY_IDX >= 0 ? TODAY_IDX : 0);
  const [slots, setSlots] = useState<Slot[][]>(() => buildDefaultGrid(capacity));
  const [isLoading, setIsLoading] = useState(true);

  const loadSlots = useCallback(async () => {
    if (!gymId) { setIsLoading(false); return; }
    setIsLoading(true);
    try {
      const dates = DAYS.map((d) => d.isoDate);
      const { data } = await supabase
        .from('availability_slots')
        .select('date, start_time, enabled, max_capacity, booked_count')
        .eq('gym_id', gymId)
        .in('date', dates);

      if (data && data.length > 0) {
        // Build lookup: "isoDate:hour" → enabled
        const lookup = new Map<string, boolean>();
        for (const row of data) {
          const hour = parseInt((row.start_time as string).split(':')[0], 10);
          lookup.set(`${row.date}:${hour}`, row.enabled ?? true);
        }

        setSlots((prev) =>
          DAYS.map((day, di) =>
            HOURS.map((h, hi) => {
              const key = `${day.isoDate}:${h}`;
              // If the DB has a row for this slot, use its enabled value.
              // If not (no row), the slot defaults to enabled.
              const enabled = lookup.has(key) ? lookup.get(key)! : true;
              return { ...prev[di][hi], enabled };
            })
          )
        );
      }
    } catch (e) {
      console.warn('[availability] fetch error:', e);
    }
    setIsLoading(false);
  }, [gymId]);

  useEffect(() => { loadSlots(); }, [loadSlots]);

  const toggleSlot = async (dayIdx: number, hourIdx: number) => {
    const slot = slots[dayIdx][hourIdx];
    const newEnabled = !slot.enabled;

    // Optimistic update
    setSlots((prev) =>
      prev.map((day, di) =>
        di !== dayIdx
          ? day
          : day.map((s, si) => si !== hourIdx ? s : { ...s, enabled: newEnabled })
      )
    );

    if (!gymId) return;

    const isoDate = DAYS[dayIdx].isoDate;
    const startTime = `${String(slot.hour).padStart(2, '0')}:00:00`;
    const endTime = `${String(slot.hour + 1).padStart(2, '0')}:00:00`;

    const { error } = await supabase.from('availability_slots').upsert(
      {
        gym_id: gymId,
        date: isoDate,
        start_time: startTime,
        end_time: endTime,
        max_capacity: capacity,
        booked_count: slot.booked,
        enabled: newEnabled,
      },
      { onConflict: 'gym_id,date,start_time,end_time' }
    );

    if (error) {
      console.warn('[availability] upsert error:', error.message);
      // Revert optimistic update on failure
      setSlots((prev) =>
        prev.map((day, di) =>
          di !== dayIdx
            ? day
            : day.map((s, si) => si !== hourIdx ? s : { ...s, enabled: slot.enabled })
        )
      );
    }
  };

  const todaySlots = slots[selectedDay];
  const enabledCount = todaySlots.filter((s) => s.enabled).length;
  const totalBooked = todaySlots.reduce((sum, s) => sum + (s.enabled ? s.booked : 0), 0);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerSub}>Partner Portal</Text>
        <Text style={styles.headerTitle}>Availability</Text>
      </View>

      {/* Day selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dayRow}
      >
        {DAYS.map((d, i) => (
          <TouchableOpacity
            key={d.isoDate}
            style={[styles.dayTab, selectedDay === i && styles.dayTabActive]}
            onPress={() => setSelectedDay(i)}
          >
            <Text style={[styles.dayLabel, selectedDay === i && styles.dayLabelActive]}>
              {d.label}
            </Text>
            <Text style={[styles.dayDate, selectedDay === i && { color: brandColors.secondary }]}>
              {d.dateStr.split(' ').slice(1, 3).join(' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Summary strip */}
      <View style={styles.summaryStrip}>
        <SummaryChip label="Slots Open" value={`${enabledCount}/${HOURS.length}`} color={brandColors.secondary} />
        <SummaryChip label="Total Booked" value={`${totalBooked}`} color={brandColors.primary} />
        <SummaryChip label="Capacity" value={`${capacity}/slot`} color="#7B61FF" />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={brandColors.primary} size="large" />
          <Text style={styles.loadingText}>Loading slots…</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.hint}>Tap a slot to toggle it on/off</Text>
          {todaySlots.map((slot, idx) => {
            const fillPct =
              slot.enabled && slot.maxCapacity > 0
                ? Math.min((slot.booked / slot.maxCapacity) * 100, 100)
                : 0;
            const fillColor =
              fillPct > 80 ? '#FF5252'
              : fillPct > 50 ? brandColors.secondary
              : brandColors.primary;

            return (
              <TouchableOpacity
                key={slot.hour}
                style={[styles.slotRow, !slot.enabled && styles.slotRowDisabled]}
                onPress={() => toggleSlot(selectedDay, idx)}
                activeOpacity={0.7}
              >
                <View style={styles.slotTimeCol}>
                  <Text style={[styles.slotTime, !slot.enabled && { opacity: 0.3 }]}>
                    {slot.label}
                  </Text>
                </View>

                <View style={styles.slotBarCol}>
                  <View style={styles.slotBarBg}>
                    {slot.enabled && (
                      <View
                        style={[styles.slotBarFill, { width: `${fillPct}%`, backgroundColor: fillColor }]}
                      />
                    )}
                  </View>
                  {slot.enabled ? (
                    <Text style={styles.slotBookedText}>
                      {slot.booked}/{slot.maxCapacity} booked
                    </Text>
                  ) : (
                    <Text style={styles.slotClosedText}>Closed</Text>
                  )}
                </View>

                <View style={[styles.toggleDot, slot.enabled ? styles.toggleOn : styles.toggleOff]} />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

function SummaryChip({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.summaryChip, { borderColor: color + '40' }]}>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 12 },
  headerSub: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, fontWeight: '600' },
  headerTitle: { color: brandColors.onBackground, fontSize: 22, fontWeight: '800', marginTop: 2 },
  dayRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 12 },
  dayTab: {
    width: 68, paddingVertical: 10, borderRadius: 10,
    backgroundColor: brandColors.surface,
    borderWidth: 1, borderColor: brandColors.outline,
    alignItems: 'center', gap: 2,
  },
  dayTabActive: {
    backgroundColor: brandColors.secondary + '20',
    borderColor: brandColors.secondary,
  },
  dayLabel: { color: brandColors.onSurface, fontSize: 12, fontWeight: '700' },
  dayLabelActive: { color: brandColors.secondary },
  dayDate: { color: brandColors.onSurface, opacity: 0.4, fontSize: 10 },
  summaryStrip: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 8 },
  summaryChip: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    backgroundColor: brandColors.surface,
    borderWidth: 1, alignItems: 'center', gap: 2,
  },
  summaryValue: { fontSize: 16, fontWeight: '800' },
  summaryLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 10, fontWeight: '600' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100, gap: 8 },
  hint: {
    color: brandColors.onSurface, opacity: 0.4, fontSize: 12,
    textAlign: 'center', marginBottom: 4,
  },
  slotRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: brandColors.surface, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: brandColors.outline,
  },
  slotRowDisabled: { opacity: 0.5 },
  slotTimeCol: { width: 64 },
  slotTime: { color: brandColors.onSurface, fontSize: 12, fontWeight: '700' },
  slotBarCol: { flex: 1, gap: 4 },
  slotBarBg: { height: 6, borderRadius: 3, backgroundColor: brandColors.background, overflow: 'hidden' },
  slotBarFill: { height: 6, borderRadius: 3 },
  slotBookedText: { color: brandColors.onSurface, opacity: 0.5, fontSize: 10 },
  slotClosedText: { color: brandColors.onSurface, opacity: 0.3, fontSize: 10, fontStyle: 'italic' },
  toggleDot: { width: 10, height: 10, borderRadius: 5 },
  toggleOn: { backgroundColor: brandColors.secondary },
  toggleOff: { backgroundColor: brandColors.outline },
});
