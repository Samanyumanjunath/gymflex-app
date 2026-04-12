import { ScrollView, View, Text, StyleSheet, StatusBar, TouchableOpacity } from 'react-native';
import { usePartnerStore } from '@/store/partner';
import { brandColors } from '@/config/theme';

const MOCK_PAYOUT_HISTORY = [
  { id: 'po-001', period: 'Feb 2026', gross: 52400, commission: 13100, net: 39300, status: 'processed', date: '2026-03-05' },
  { id: 'po-002', period: 'Jan 2026', gross: 44800, commission: 11200, net: 33600, status: 'processed', date: '2026-02-05' },
  { id: 'po-003', period: 'Dec 2025', gross: 61000, commission: 15250, net: 45750, status: 'processed', date: '2026-01-05' },
  { id: 'po-004', period: 'Nov 2025', gross: 38200, commission: 9550, net: 28650, status: 'processed', date: '2025-12-05' },
];

export default function PayoutsScreen() {
  const { gymProfile, monthRevenue, pendingPayout } = usePartnerStore();
  const commission = monthRevenue - pendingPayout;
  const commissionPct = Math.round((commission / monthRevenue) * 100);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerSub}>Partner Portal</Text>
        <Text style={styles.headerTitle}>Revenue & Payouts</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Pending payout hero */}
        <View style={styles.heroBanner}>
          <Text style={styles.heroLabel}>Pending Payout (Mar 2026)</Text>
          <Text style={styles.heroAmount}>₹{pendingPayout.toLocaleString()}</Text>
          <View style={styles.heroMeta}>
            <MetaChip label="Gross Revenue" value={`₹${monthRevenue.toLocaleString()}`} />
            <MetaChip label="Platform Fee" value={`₹${commission.toLocaleString()} (${commissionPct}%)`} color="#FF6D00" />
          </View>
          <View style={styles.payoutBarBg}>
            <View style={[styles.payoutBarFill, { flex: pendingPayout }]} />
            <View style={[styles.commissionFill, { flex: commission }]} />
          </View>
          <View style={styles.payoutLegend}>
            <LegendItem color={brandColors.primary} label="Your share" />
            <LegendItem color={brandColors.secondary} label="Platform fee" />
          </View>
          <TouchableOpacity style={styles.payoutBtn}>
            <Text style={styles.payoutBtnText}>Request Early Payout</Text>
          </TouchableOpacity>
          <Text style={styles.payoutNote}>DEMO — payouts processed on 5th of each month</Text>
        </View>

        {/* This month breakdown */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Mar 2026 — Breakdown</Text>
          <BreakdownRow label="Day Passes sold" value="9" amount="₹1,575" />
          <BreakdownRow label="3-Day Passes sold" value="4" amount="₹1,900" />
          <BreakdownRow label="5-Visit Passes sold" value="3" amount="₹2,175" />
          <View style={styles.divider} />
          <BreakdownRow label="Gross Revenue" value="" amount={`₹${monthRevenue.toLocaleString()}`} highlight />
          <BreakdownRow label="GymFlex Commission (25%)" value="" amount={`-₹${commission.toLocaleString()}`} negative />
          <BreakdownRow label="Net Payout" value="" amount={`₹${pendingPayout.toLocaleString()}`} highlight />
        </View>

        {/* Payout history */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payout History</Text>
          {MOCK_PAYOUT_HISTORY.map((p) => (
            <PayoutHistoryRow key={p.id} payout={p} />
          ))}
        </View>

        {/* Bank details */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Payout Settings</Text>
          <View style={styles.bankRow}>
            <Text style={styles.bankLabel}>Bank Account</Text>
            <Text style={styles.bankValue}>{gymProfile?.bankAccount ?? '••••••••1234'}</Text>
          </View>
          <View style={styles.bankRow}>
            <Text style={styles.bankLabel}>UPI ID</Text>
            <Text style={styles.bankValue}>{gymProfile?.upiId ?? 'gym@upi'}</Text>
          </View>
          <View style={styles.bankRow}>
            <Text style={styles.bankLabel}>Payout Schedule</Text>
            <Text style={styles.bankValue}>Monthly (5th)</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function MetaChip({ label, value, color = brandColors.primary }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.metaChip}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={[styles.metaValue, { color }]}>{value}</Text>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

function BreakdownRow({
  label, value, amount, highlight, negative,
}: { label: string; value: string; amount: string; highlight?: boolean; negative?: boolean }) {
  return (
    <View style={styles.breakdownRow}>
      <Text style={[styles.breakdownLabel, highlight && { color: brandColors.onBackground, fontWeight: '700' }]}>
        {label}
      </Text>
      {value ? <Text style={styles.breakdownCount}>{value}</Text> : null}
      <Text style={[
        styles.breakdownAmount,
        highlight && { color: brandColors.primary },
        negative && { color: '#FF5252' },
      ]}>
        {amount}
      </Text>
    </View>
  );
}

function PayoutHistoryRow({ payout }: { payout: typeof MOCK_PAYOUT_HISTORY[0] }) {
  return (
    <View style={styles.historyRow}>
      <View style={styles.historyLeft}>
        <Text style={styles.historyPeriod}>{payout.period}</Text>
        <Text style={styles.historyDate}>{payout.date}</Text>
      </View>
      <View style={styles.historyRight}>
        <Text style={styles.historyNet}>₹{payout.net.toLocaleString()}</Text>
        <View style={styles.processedBadge}>
          <Text style={styles.processedText}>Paid</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: brandColors.background },
  header: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16 },
  headerSub: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, fontWeight: '600' },
  headerTitle: { color: brandColors.onBackground, fontSize: 22, fontWeight: '800', marginTop: 2 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 100, gap: 14 },
  // Hero
  heroBanner: {
    backgroundColor: brandColors.surface, borderRadius: 16, padding: 20,
    borderWidth: 1, borderColor: brandColors.primary + '30', gap: 12,
  },
  heroLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, fontWeight: '600' },
  heroAmount: { color: brandColors.primary, fontSize: 36, fontWeight: '900' },
  heroMeta: { flexDirection: 'row', gap: 10 },
  metaChip: {
    flex: 1, backgroundColor: brandColors.background,
    borderRadius: 10, padding: 10, gap: 2, borderWidth: 1, borderColor: brandColors.outline,
  },
  metaLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 10 },
  metaValue: { fontSize: 13, fontWeight: '700' },
  payoutBarBg: {
    height: 8, borderRadius: 4, flexDirection: 'row', overflow: 'hidden',
  },
  payoutBarFill: { backgroundColor: brandColors.primary, borderRadius: 4 },
  commissionFill: { backgroundColor: brandColors.secondary, borderRadius: 4 },
  payoutLegend: { flexDirection: 'row', gap: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { color: brandColors.onSurface, opacity: 0.6, fontSize: 11 },
  payoutBtn: {
    backgroundColor: brandColors.primary, borderRadius: 10,
    paddingVertical: 12, alignItems: 'center',
  },
  payoutBtnText: { color: '#000', fontSize: 15, fontWeight: '800' },
  payoutNote: {
    color: brandColors.onSurface, opacity: 0.4, fontSize: 11, textAlign: 'center',
  },
  // Card
  card: {
    backgroundColor: brandColors.surface, borderRadius: 14, padding: 16,
    borderWidth: 1, borderColor: brandColors.outline, gap: 10,
  },
  sectionTitle: { color: brandColors.onBackground, fontSize: 15, fontWeight: '700' },
  divider: { height: 1, backgroundColor: brandColors.outline },
  // Breakdown
  breakdownRow: { flexDirection: 'row', alignItems: 'center' },
  breakdownLabel: { flex: 1, color: brandColors.onSurface, fontSize: 13, opacity: 0.7 },
  breakdownCount: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13, marginRight: 12 },
  breakdownAmount: { color: brandColors.onSurface, fontSize: 13, fontWeight: '600' },
  // Payout history
  historyRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  historyLeft: { gap: 2 },
  historyPeriod: { color: brandColors.onSurface, fontSize: 14, fontWeight: '600' },
  historyDate: { color: brandColors.onSurface, opacity: 0.4, fontSize: 11 },
  historyRight: { alignItems: 'flex-end', gap: 4 },
  historyNet: { color: brandColors.primary, fontSize: 15, fontWeight: '800' },
  processedBadge: {
    backgroundColor: brandColors.primary + '20', borderRadius: 6,
    paddingHorizontal: 8, paddingVertical: 2,
  },
  processedText: { color: brandColors.primary, fontSize: 11, fontWeight: '700' },
  // Bank
  bankRow: { flexDirection: 'row', justifyContent: 'space-between' },
  bankLabel: { color: brandColors.onSurface, opacity: 0.5, fontSize: 13 },
  bankValue: { color: brandColors.onSurface, fontSize: 13, fontWeight: '600' },
});
