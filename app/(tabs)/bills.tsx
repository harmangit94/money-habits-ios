import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, getNextDueDate, getDaysUntilDue, formatDate, CATEGORIES, BILL_FREQUENCIES } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import { format, isThisWeek } from 'date-fns';
import type { BillFrequency, TransactionCategory } from '@/types';
import { Select } from '@/components/Select';

function BillForm({ onClose }: { onClose: () => void }) {
  const { addBill } = useBudgetStore();
  const [name, setName]     = useState('');
  const [amount, setAmount] = useState('');
  const [lastPaid, setLastPaid] = useState(new Date().toISOString().split('T')[0]);
  const [freq, setFreq]     = useState<BillFrequency>('monthly');
  const [cat, setCat]       = useState<TransactionCategory>('Utilities');

  function save() {
    const amt = parseFloat(amount);
    if (!name || isNaN(amt) || amt <= 0) { Alert.alert('Error', 'Fill in all required fields'); return; }
    addBill({ name, amount: amt, lastPaidDate: new Date(lastPaid).toISOString(), frequency: freq, category: cat });
    onClose();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formRow}><Text style={styles.label}>Bill Name *</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Netflix" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Amount (AUD) *</Text>
          <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Last Paid Date</Text>
          <TextInput style={styles.input} value={lastPaid} onChangeText={setLastPaid} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Frequency</Text>
          <Select options={BILL_FREQUENCIES.map((f) => ({ value: f, label: f.charAt(0).toUpperCase() + f.slice(1) }))} value={freq} onChange={(v) => setFreq(v as BillFrequency)} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Category</Text>
          <Select options={CATEGORIES.map((c) => ({ value: c, label: c }))} value={cat} onChange={(v) => setCat(v as TransactionCategory)} />
        </View>
        <TouchableOpacity style={styles.btn} onPress={save}>
          <Text style={styles.btnText}>Add Bill</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function urgencyColor(days: number) {
  if (days < 0 || days <= 3) return colors.rose;
  if (days <= 7) return colors.orange;
  return colors.emerald;
}

export default function BillsScreen() {
  const { bills, markBillAsPaid, removeBill } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);

  const sorted = [...bills].sort((a, b) => getNextDueDate(a).getTime() - getNextDueDate(b).getTime());
  const thisWeek = sorted.filter((b) => isThisWeek(getNextDueDate(b), { weekStartsOn: 1 }));
  const thisWeekIds = new Set(thisWeek.map((b) => b.id));
  const remaining = sorted.filter((b) => !thisWeekIds.has(b.id));

  const estMonthly = bills.reduce((s, b) => {
    const f: Record<string, number> = { weekly: 4.33, 'bi-weekly': 2.17, monthly: 1, quarterly: 1/3, yearly: 1/12 };
    return s + b.amount * (f[b.frequency] ?? 1);
  }, 0);

  function renderBill(bill: (typeof bills)[0]) {
    const nextDue = getNextDueDate(bill);
    const days = getDaysUntilDue(bill);
    const uc = urgencyColor(days);
    return (
      <View key={bill.id} style={[styles.billCard, days <= 3 && styles.billCardUrgent]}>
        <View style={[styles.urgencyBar, { backgroundColor: uc }]} />
        <View style={{ flex: 1 }}>
          <View style={styles.billTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.billName}>{bill.name}</Text>
              <Text style={styles.billMeta}>{bill.category} · Due {format(nextDue, 'EEE, MMM d')}</Text>
              <Text style={styles.billMeta}>Last paid: {formatDate(bill.lastPaidDate)}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Text style={styles.billAmount}>{formatCurrency(bill.amount)}</Text>
              <View style={[styles.urgencyBadge, { backgroundColor: uc + '20' }]}>
                <Text style={[styles.urgencyText, { color: uc }]}>
                  {days < 0 ? 'Overdue' : days === 0 ? 'Today' : `${days}d left`}
                </Text>
              </View>
            </View>
          </View>
          <View style={styles.billActions}>
            <TouchableOpacity style={styles.paidBtn} onPress={() => markBillAsPaid(bill.id)}>
              <Ionicons name="checkmark-circle" size={14} color={colors.emerald} />
              <Text style={[styles.paidText, { color: colors.emerald }]}>Mark Paid</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => Alert.alert('Delete Bill', `Delete "${bill.name}"?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => removeBill(bill.id) }])}>
              <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Upcoming Bills</Text>
          <Text style={styles.pageSub}>Est. monthly: {formatCurrency(estMonthly)}</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAdding(true)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        {bills.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={colors.textMuted} style={{ opacity: 0.3 }} />
            <Text style={styles.emptyText}>No bills yet</Text>
            <TouchableOpacity style={styles.btn} onPress={() => setAdding(true)}>
              <Text style={styles.btnText}>Add Bill</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {thisWeek.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionLabel, { color: colors.orange }]}>Due This Week ({thisWeek.length})</Text>
                {thisWeek.map(renderBill)}
              </View>
            )}
            {remaining.length > 0 && (
              <View style={styles.section}>
                {thisWeek.length > 0 && <Text style={styles.sectionLabel}>Upcoming</Text>}
                {remaining.map(renderBill)}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <Modal visible={adding} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Recurring Bill</Text>
          <TouchableOpacity onPress={() => setAdding(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <BillForm onClose={() => setAdding(false)} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  pageTitle: { fontSize: font.xl, fontWeight: '800', color: colors.text },
  pageSub: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  addBtn: { backgroundColor: colors.primary, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  section: { marginBottom: spacing.md },
  sectionLabel: { fontSize: font.sm, fontWeight: '700', color: colors.textMuted, marginBottom: spacing.sm },
  billCard: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.lg, marginBottom: spacing.sm, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  billCardUrgent: { borderWidth: 1, borderColor: '#fecdd3' },
  urgencyBar: { width: 4 },
  billTop: { flexDirection: 'row', padding: spacing.md, flex: 1 },
  billName: { fontSize: font.base, fontWeight: '700', color: colors.text },
  billMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  billAmount: { fontSize: font.base, fontWeight: '700', color: colors.text },
  urgencyBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  urgencyText: { fontSize: 11, fontWeight: '700' },
  billActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  paidBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  paidText: { fontSize: font.sm, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: spacing.md },
  emptyText: { fontSize: font.base, color: colors.textMuted },
  formScroll: { padding: spacing.lg, paddingBottom: 40 },
  formRow: { marginBottom: spacing.md },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.base, color: colors.text, backgroundColor: colors.surface },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: font.lg, fontWeight: '700', color: colors.text },
});
