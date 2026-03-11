import { ScrollView, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, getNextDueDate, getDaysUntilDue, isThisWeekEntry, getCardGradient, formatDate } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import { isSameMonth, parseISO, isThisWeek, format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

export default function Dashboard() {
  const { creditCards, accounts, transactions, bills, incomeEntries } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = new Date();

  const totalDebt = creditCards.reduce((s, c) => s + c.balance, 0);
  const totalAvailable = creditCards.reduce((s, c) => s + Math.max(0, c.limit - c.balance), 0);
  const totalAccountBalance = accounts.reduce((s, a) => s + a.balance, 0);

  const thisWeekIncome = incomeEntries.filter((e) => isThisWeekEntry(e.date)).reduce((s, e) => s + e.amount, 0);
  const billsDueThisWeek = bills.filter((b) => isThisWeek(getNextDueDate(b), { weekStartsOn: 1 }));
  const billsDueMonth = bills.filter((b) => isSameMonth(getNextDueDate(b), now));

  const thisMonthExpenses = transactions.filter((t) => t.type === 'expense' && isSameMonth(parseISO(t.date), now)).reduce((s, t) => s + t.amount, 0);
  const thisMonthIncome = incomeEntries.filter((e) => isSameMonth(parseISO(e.date), now)).reduce((s, e) => s + e.amount, 0);
  const cashFlow = thisMonthIncome - thisMonthExpenses;

  const recent = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: spacing.xl }}>
      {/* Header */}
      <LinearGradient colors={['#6366f1', '#4f46e5']} style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.headerSub}>Good morning 👋</Text>
        <Text style={styles.headerTitle}>Your Budget</Text>
        <View style={styles.heroRow}>
          <View>
            <Text style={styles.heroLabel}>Account Balance</Text>
            <Text style={styles.heroValue}>{formatCurrency(totalAccountBalance)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.heroLabel}>Credit Owed</Text>
            <Text style={[styles.heroValue, { color: '#fca5a5' }]}>{formatCurrency(totalDebt)}</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.body}>
        {/* Summary cards */}
        <View style={styles.grid}>
          {[
            { label: 'This Week Income', value: formatCurrency(thisWeekIncome), icon: 'trending-up', color: colors.emerald, bg: '#d1fae5' },
            { label: 'Bills This Month', value: String(billsDueMonth.length), icon: 'calendar', color: colors.orange, bg: '#ffedd5' },
            { label: 'Cash Flow', value: formatCurrency(Math.abs(cashFlow)), icon: 'swap-vertical', color: cashFlow >= 0 ? colors.blue : colors.rose, bg: cashFlow >= 0 ? '#dbeafe' : '#ffe4e6' },
            { label: 'Credit Available', value: formatCurrency(totalAvailable), icon: 'card', color: colors.primary, bg: '#e0e7ff' },
            { label: 'Total Savings', value: formatCurrency(totalAccountBalance), icon: 'wallet', color: '#7c3aed', bg: '#ede9fe' },
          ].map((item) => (
            <View key={item.label} style={styles.summaryCard}>
              <View style={[styles.summaryIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon as any} size={18} color={item.color} />
              </View>
              <Text style={styles.summaryValue}>{item.value}</Text>
              <Text style={styles.summaryLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Bills due this week */}
        {billsDueThisWeek.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.orange }]}>Due This Week</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/bills')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            {billsDueThisWeek.map((b) => {
              const days = getDaysUntilDue(b);
              return (
                <View key={b.id} style={styles.billRow}>
                  <View style={[styles.urgencyDot, { backgroundColor: days <= 0 ? colors.rose : days <= 3 ? colors.rose : colors.orange }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.billName}>{b.name}</Text>
                    <Text style={styles.billDue}>Due {format(getNextDueDate(b), 'EEE, MMM d')}</Text>
                  </View>
                  <Text style={[styles.billAmount, days <= 3 && { color: colors.rose }]}>{formatCurrency(b.amount)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Credit cards */}
        {creditCards.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Credit Cards</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/cards')}>
                <Text style={styles.seeAll}>Manage</Text>
              </TouchableOpacity>
            </View>
            {creditCards.map((card) => {
              const available = Math.max(0, card.limit - card.balance);
              const pct = card.limit > 0 ? (available / card.limit) * 100 : 0;
              return (
                <View key={card.id} style={styles.cardRow}>
                  <LinearGradient colors={getCardGradient(card.color)} style={styles.cardDot} />
                  <View style={{ flex: 1 }}>
                    <View style={styles.cardRowTop}>
                      <Text style={styles.cardRowName}>{card.name}</Text>
                      <Text style={styles.cardRowPct}>{Math.round(pct)}% left</Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: colors.emerald }]} />
                    </View>
                  </View>
                  <Text style={styles.cardRowDebt}>{formatCurrency(card.balance)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Recent expenses */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Expenses</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/expenses')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          {recent.length === 0 ? (
            <Text style={styles.empty}>No expenses yet</Text>
          ) : (
            recent.map((t) => (
              <View key={t.id} style={styles.txRow}>
                <View style={[styles.txDot, { backgroundColor: t.type === 'expense' ? colors.rose : colors.emerald }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.txDesc}>{t.description}</Text>
                  <Text style={styles.txMeta}>{t.category} · {formatDate(t.date)}</Text>
                </View>
                <Text style={[styles.txAmt, { color: t.type === 'expense' ? colors.rose : colors.emerald }]}>
                  {t.type === 'expense' ? '−' : '+'}{formatCurrency(t.amount)}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  headerSub: { color: 'rgba(255,255,255,0.7)', fontSize: font.sm },
  headerTitle: { color: '#fff', fontSize: font.xxl, fontWeight: '800', marginBottom: spacing.md },
  heroRow: { flexDirection: 'row', justifyContent: 'space-between' },
  heroLabel: { color: 'rgba(255,255,255,0.7)', fontSize: font.sm },
  heroValue: { color: '#fff', fontSize: font.xl, fontWeight: '700', marginTop: 2 },
  body: { padding: spacing.lg, gap: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryCard: { flex: 1, minWidth: '45%', backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  summaryIcon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  summaryValue: { fontSize: font.lg, fontWeight: '700', color: colors.text },
  summaryLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { fontSize: font.base, fontWeight: '700', color: colors.text },
  seeAll: { fontSize: font.sm, color: colors.primary, fontWeight: '600' },
  billRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm },
  urgencyDot: { width: 8, height: 8, borderRadius: 4 },
  billName: { fontSize: font.sm, fontWeight: '600', color: colors.text },
  billDue: { fontSize: 11, color: colors.textMuted },
  billAmount: { fontSize: font.sm, fontWeight: '700', color: colors.text },
  cardRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm },
  cardDot: { width: 12, height: 12, borderRadius: 6 },
  cardRowTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  cardRowName: { fontSize: font.sm, fontWeight: '600', color: colors.text },
  cardRowPct: { fontSize: 11, color: colors.textMuted },
  progressTrack: { height: 6, backgroundColor: colors.surface, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6, borderRadius: 3 },
  cardRowDebt: { fontSize: font.sm, fontWeight: '700', color: colors.rose },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  txDot: { width: 8, height: 8, borderRadius: 4 },
  txDesc: { fontSize: font.sm, fontWeight: '600', color: colors.text },
  txMeta: { fontSize: 11, color: colors.textMuted },
  txAmt: { fontSize: font.sm, fontWeight: '700' },
  empty: { fontSize: font.sm, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
});
