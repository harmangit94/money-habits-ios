import { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, KeyboardAvoidingView, Platform, ActionSheetIOS } from 'react-native';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, getNextDueDate, getDaysUntilDue, isThisWeekEntry, getCardGradient, formatDate, CATEGORIES, BILL_FREQUENCIES } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import { isSameMonth, parseISO, isThisWeek, format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Select } from '@/components/Select';
import type { TransactionCategory } from '@/types';

type LinkType = 'none' | 'credit-card' | 'account';

function QuickExpenseForm({ onClose }: { onClose: () => void }) {
  const { addTransaction, creditCards, accounts } = useBudgetStore();
  const [desc, setDesc]         = useState('');
  const [amount, setAmount]     = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Other');
  const [linkType, setLinkType] = useState<LinkType>('none');
  const [cardId, setCardId]     = useState('');
  const [accId, setAccId]       = useState('');

  const linkOptions = [
    { value: 'none', label: 'No account linked' },
    ...(creditCards.length > 0 ? [{ value: 'credit-card', label: 'Credit Card' }] : []),
    ...(accounts.length > 0 ? [{ value: 'account', label: 'Debit Account' }] : []),
  ];

  function save() {
    const amt = parseFloat(amount);
    if (!desc || isNaN(amt) || amt <= 0) {
      Alert.alert('Error', 'Enter a description and a valid amount');
      return;
    }
    addTransaction({
      description: desc,
      amount: amt,
      date: new Date().toISOString(),
      category,
      type: 'expense',
      cardId: linkType === 'credit-card' && cardId ? cardId : undefined,
      accountId: linkType === 'account' && accId ? accId : undefined,
    });
    onClose();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={formStyles.scroll} keyboardShouldPersistTaps="handled">
        <View style={formStyles.row}>
          <Text style={formStyles.label}>Description *</Text>
          <TextInput
            style={formStyles.input}
            value={desc}
            onChangeText={setDesc}
            placeholder="e.g. Woolworths, Coffee"
            placeholderTextColor={colors.textMuted}
          />
        </View>
        <View style={formStyles.row}>
          <Text style={formStyles.label}>Amount (AUD) *</Text>
          <TextInput
            style={formStyles.input}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
          />
        </View>
        <View style={formStyles.row}>
          <Text style={formStyles.label}>Category</Text>
          <Select
            options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            value={category}
            onChange={(v) => setCategory(v as TransactionCategory)}
          />
        </View>
        <View style={formStyles.row}>
          <Text style={formStyles.label}>Charge to</Text>
          <Select
            options={linkOptions}
            value={linkType}
            onChange={(v) => { setLinkType(v as LinkType); setCardId(''); setAccId(''); }}
          />
        </View>
        {linkType === 'credit-card' && creditCards.length > 0 && (
          <View style={formStyles.row}>
            <Text style={formStyles.label}>Credit Card</Text>
            <Select
              options={creditCards.map((c) => ({ value: c.id, label: c.name }))}
              value={cardId}
              onChange={setCardId}
              placeholder="Choose a card"
            />
          </View>
        )}
        {linkType === 'account' && accounts.length > 0 && (
          <View style={formStyles.row}>
            <Text style={formStyles.label}>Account</Text>
            <Select
              options={accounts.map((a) => ({ value: a.id, label: a.name }))}
              value={accId}
              onChange={setAccId}
              placeholder="Choose an account"
            />
          </View>
        )}
        <TouchableOpacity style={formStyles.btn} onPress={save}>
          <Text style={formStyles.btnText}>Add Expense</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const formStyles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: 40 },
  row: { marginBottom: spacing.md },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.base, color: colors.text, backgroundColor: colors.surface },
  btn: { backgroundColor: colors.rose, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
});

function WeeklyBudgetCard() {
  const { transactions, weeklyBudget, setWeeklyBudget } = useBudgetStore();
  const [editOpen, setEditOpen] = useState(false);
  const [inputVal, setInputVal] = useState('');

  const thisWeekSpent = transactions
    .filter((t) => t.type === 'expense' && isThisWeekEntry(t.date))
    .reduce((s, t) => s + t.amount, 0);

  const remaining = weeklyBudget !== null ? weeklyBudget - thisWeekSpent : null;
  const pct = weeklyBudget ? Math.min((thisWeekSpent / weeklyBudget) * 100, 100) : 0;
  const barColor = pct >= 90 ? colors.rose : pct >= 70 ? colors.orange : colors.emerald;
  const isOver = remaining !== null && remaining < 0;

  function openEdit() {
    setInputVal(weeklyBudget ? String(weeklyBudget) : '');
    setEditOpen(true);
  }

  function save() {
    const amt = parseFloat(inputVal);
    if (isNaN(amt) || amt <= 0) {
      Alert.alert('Invalid amount', 'Please enter a number greater than 0');
      return;
    }
    setWeeklyBudget(amt);
    setEditOpen(false);
  }

  function handleLongPress() {
    if (!weeklyBudget) return;
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Edit Budget', 'Remove Budget', 'Cancel'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        (idx) => {
          if (idx === 0) openEdit();
          if (idx === 1) setWeeklyBudget(null);
        }
      );
    } else {
      Alert.alert('Weekly Budget', 'What would you like to do?', [
        { text: 'Edit', onPress: openEdit },
        { text: 'Remove', style: 'destructive', onPress: () => setWeeklyBudget(null) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  }

  return (
    <>
      <TouchableOpacity
        style={budgetStyles.card}
        onPress={weeklyBudget ? undefined : openEdit}
        onLongPress={handleLongPress}
        activeOpacity={weeklyBudget ? 1 : 0.7}
      >
        <View style={budgetStyles.row}>
          <View style={[budgetStyles.icon, { backgroundColor: '#ede9fe' }]}>
            <Ionicons name="wallet-outline" size={18} color="#7c3aed" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={budgetStyles.title}>Weekly Budget</Text>
            {weeklyBudget ? (
              <Text style={[budgetStyles.sub, isOver && { color: colors.rose }]}>
                {isOver
                  ? `Over by ${formatCurrency(Math.abs(remaining!))}`
                  : `${formatCurrency(remaining!)} remaining`}
              </Text>
            ) : (
              <Text style={[budgetStyles.sub, { color: colors.primary }]}>Tap to set a budget</Text>
            )}
          </View>
          {weeklyBudget && (
            <TouchableOpacity onPress={openEdit} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="pencil-outline" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {weeklyBudget ? (
          <>
            <View style={budgetStyles.track}>
              <View style={[budgetStyles.fill, { width: `${pct}%` as any, backgroundColor: barColor }]} />
            </View>
            <View style={budgetStyles.footer}>
              <Text style={budgetStyles.footerText}>Spent {formatCurrency(thisWeekSpent)}</Text>
              <Text style={budgetStyles.footerText}>of {formatCurrency(weeklyBudget)}</Text>
            </View>
          </>
        ) : null}
      </TouchableOpacity>

      <Modal visible={editOpen} animationType="slide" presentationStyle="pageSheet">
        <View style={budgetStyles.modalHeader}>
          <Text style={budgetStyles.modalTitle}>{weeklyBudget ? 'Edit' : 'Set'} Weekly Budget</Text>
          <TouchableOpacity onPress={() => setEditOpen(false)}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={budgetStyles.modalBody}>
            <Text style={budgetStyles.modalLabel}>Weekly spending limit (AUD)</Text>
            <TextInput
              style={budgetStyles.modalInput}
              value={inputVal}
              onChangeText={setInputVal}
              keyboardType="decimal-pad"
              placeholder="e.g. 500"
              placeholderTextColor={colors.textMuted}
            />
            <Text style={budgetStyles.modalHint}>
              All expenses this week will count toward this budget. Resets every Monday.
            </Text>
            <TouchableOpacity style={budgetStyles.modalBtn} onPress={save}>
              <Text style={budgetStyles.modalBtnText}>Save Budget</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const budgetStyles = StyleSheet.create({
  card:       { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  row:        { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  icon:       { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  title:      { fontSize: font.base, fontWeight: '700', color: colors.text },
  sub:        { fontSize: font.sm, color: colors.textMuted, marginTop: 1 },
  track:      { height: 8, backgroundColor: colors.surface, borderRadius: 4, overflow: 'hidden', marginBottom: 6 },
  fill:       { height: 8, borderRadius: 4 },
  footer:     { flexDirection: 'row', justifyContent: 'space-between' },
  footerText: { fontSize: 11, color: colors.textMuted },
  modalHeader:  { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle:   { fontSize: font.lg, fontWeight: '700', color: colors.text },
  modalBody:    { padding: spacing.lg, gap: spacing.md },
  modalLabel:   { fontSize: font.sm, fontWeight: '600', color: colors.textMuted },
  modalInput:   { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.lg, color: colors.text, backgroundColor: colors.surface },
  modalHint:    { fontSize: 12, color: colors.textMuted, lineHeight: 18 },
  modalBtn:     { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center' },
  modalBtnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
});

export default function Dashboard() {
  const { creditCards, accounts, transactions, bills, incomeEntries } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = new Date();
  const [addingExpense, setAddingExpense] = useState(false);

  const totalDebt           = creditCards.reduce((s, c) => s + c.balance, 0);
  const totalAvailable      = creditCards.reduce((s, c) => s + Math.max(0, c.limit - c.balance), 0);
  const totalAccountBalance = accounts.reduce((s, a) => s + a.balance, 0);

  const thisWeekIncome   = incomeEntries.filter((e) => isThisWeekEntry(e.date)).reduce((s, e) => s + e.amount, 0);
  const billsDueThisWeek = bills.filter((b) => isThisWeek(getNextDueDate(b), { weekStartsOn: 1 }));
  const billsDueMonth    = bills.filter((b) => isSameMonth(getNextDueDate(b), now));

  const thisMonthExpenses = transactions.filter((t) => t.type === 'expense' && isSameMonth(parseISO(t.date), now)).reduce((s, t) => s + t.amount, 0);
  const thisMonthIncome   = incomeEntries.filter((e) => isSameMonth(parseISO(e.date), now)).reduce((s, e) => s + e.amount, 0);
  const cashFlow          = thisMonthIncome - thisMonthExpenses;

  const recent = [...transactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning 👋';
    if (h < 17) return 'Good afternoon 👋';
    return 'Good evening 👋';
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <LinearGradient colors={['#6366f1', '#4f46e5']} style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerSub}>{greeting()}</Text>
              <Text style={styles.headerTitle}>Your Budget</Text>
            </View>
            {/* Quick add expense button in header */}
            <TouchableOpacity style={styles.quickAddBtn} onPress={() => setAddingExpense(true)}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.quickAddText}>Expense</Text>
            </TouchableOpacity>
          </View>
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
              { label: 'This Week Income',  value: formatCurrency(thisWeekIncome),          icon: 'trending-up',   color: colors.emerald, bg: '#d1fae5' },
              { label: 'Bills This Month',  value: String(billsDueMonth.length),             icon: 'calendar',      color: colors.orange,  bg: '#ffedd5' },
              { label: 'Cash Flow',         value: formatCurrency(Math.abs(cashFlow)),       icon: 'swap-vertical', color: cashFlow >= 0 ? colors.blue : colors.rose, bg: cashFlow >= 0 ? '#dbeafe' : '#ffe4e6' },
              { label: 'Credit Available',  value: formatCurrency(totalAvailable),           icon: 'card',          color: colors.primary, bg: '#e0e7ff' },
              { label: 'Total Savings',     value: formatCurrency(totalAccountBalance),      icon: 'wallet',        color: '#7c3aed',      bg: '#ede9fe' },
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

          {/* Weekly Budget */}
          <WeeklyBudgetCard />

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
                    <View style={[styles.urgencyDot, { backgroundColor: days <= 3 ? colors.rose : colors.orange }]} />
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
                const pct = card.limit > 0 ? Math.min((available / card.limit) * 100, 100) : 0;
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
              <TouchableOpacity style={styles.emptyPrompt} onPress={() => setAddingExpense(true)}>
                <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
                <Text style={styles.emptyPromptText}>Tap to log your first expense</Text>
              </TouchableOpacity>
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

      {/* Floating Action Button */}
      <TouchableOpacity
        style={[styles.fab, { bottom: insets.bottom + 80 }]}
        onPress={() => setAddingExpense(true)}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* Quick Add Expense Modal */}
      <Modal visible={addingExpense} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Quick Add Expense</Text>
          <TouchableOpacity onPress={() => setAddingExpense(false)}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
        </View>
        <QuickExpenseForm onClose={() => setAddingExpense(false)} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:       { flex: 1, backgroundColor: colors.background },
  header:          { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  headerTop:       { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.md },
  headerSub:       { color: 'rgba(255,255,255,0.7)', fontSize: font.sm },
  headerTitle:     { color: '#fff', fontSize: font.xxl, fontWeight: '800' },
  quickAddBtn:     { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.md, marginTop: 4 },
  quickAddText:    { color: '#fff', fontSize: font.sm, fontWeight: '700' },
  heroRow:         { flexDirection: 'row', justifyContent: 'space-between' },
  heroLabel:       { color: 'rgba(255,255,255,0.7)', fontSize: font.sm },
  heroValue:       { color: '#fff', fontSize: font.xl, fontWeight: '700', marginTop: 2 },
  body:            { padding: spacing.lg, gap: spacing.md },
  grid:            { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryCard:     { flex: 1, minWidth: '45%', backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  summaryIcon:     { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  summaryValue:    { fontSize: font.lg, fontWeight: '700', color: colors.text },
  summaryLabel:    { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  section:         { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  sectionHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle:    { fontSize: font.base, fontWeight: '700', color: colors.text },
  seeAll:          { fontSize: font.sm, color: colors.primary, fontWeight: '600' },
  billRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm },
  urgencyDot:      { width: 8, height: 8, borderRadius: 4 },
  billName:        { fontSize: font.sm, fontWeight: '600', color: colors.text },
  billDue:         { fontSize: 11, color: colors.textMuted },
  billAmount:      { fontSize: font.sm, fontWeight: '700', color: colors.text },
  cardRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm },
  cardDot:         { width: 12, height: 12, borderRadius: 6 },
  cardRowTop:      { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  cardRowName:     { fontSize: font.sm, fontWeight: '600', color: colors.text },
  cardRowPct:      { fontSize: 11, color: colors.textMuted },
  progressTrack:   { height: 6, backgroundColor: colors.surface, borderRadius: 3, overflow: 'hidden' },
  progressFill:    { height: 6, borderRadius: 3 },
  cardRowDebt:     { fontSize: font.sm, fontWeight: '700', color: colors.rose },
  txRow:           { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  txDot:           { width: 8, height: 8, borderRadius: 4 },
  txDesc:          { fontSize: font.sm, fontWeight: '600', color: colors.text },
  txMeta:          { fontSize: 11, color: colors.textMuted },
  txAmt:           { fontSize: font.sm, fontWeight: '700' },
  emptyPrompt:     { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: spacing.md, justifyContent: 'center' },
  emptyPromptText: { fontSize: font.sm, color: colors.primary, fontWeight: '600' },
  fab:             { position: 'absolute', right: spacing.lg, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.rose, alignItems: 'center', justifyContent: 'center', shadowColor: colors.rose, shadowOpacity: 0.4, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  modalHeader:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle:      { fontSize: font.lg, fontWeight: '700', color: colors.text },
});
