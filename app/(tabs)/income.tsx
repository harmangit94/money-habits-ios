import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, formatDate, isThisWeekEntry } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import { startOfWeek, endOfWeek, format } from 'date-fns';

function IncomeForm({ onClose }: { onClose: () => void }) {
  const { addIncomeEntry } = useBudgetStore();
  const [desc, setDesc]     = useState('');
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [date, setDate]     = useState(new Date().toISOString().split('T')[0]);

  function save() {
    const amt = parseFloat(amount);
    if (!desc || isNaN(amt) || amt <= 0) { Alert.alert('Error', 'Fill in required fields'); return; }
    addIncomeEntry({ description: desc, amount: amt, source, date: new Date(date).toISOString() });
    onClose();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formRow}><Text style={styles.label}>Description *</Text>
          <TextInput style={styles.input} value={desc} onChangeText={setDesc} placeholder="e.g. Weekly salary" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Amount (AUD) *</Text>
          <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Date</Text>
          <TextInput style={styles.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Source (optional)</Text>
          <TextInput style={styles.input} value={source} onChangeText={setSource} placeholder="e.g. Employer, Freelance" placeholderTextColor={colors.textMuted} />
        </View>
        <TouchableOpacity style={styles.btn} onPress={save}>
          <Text style={styles.btnText}>Add Income</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default function IncomeScreen() {
  const { incomeEntries, removeIncomeEntry } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const now = new Date();

  const thisWeek = incomeEntries.filter((e) => isThisWeekEntry(e.date));
  const thisWeekTotal = thisWeek.reduce((s, e) => s + e.amount, 0);
  const allTotal = incomeEntries.reduce((s, e) => s + e.amount, 0);
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd   = endOfWeek(now, { weekStartsOn: 1 });

  const sorted = [...incomeEntries].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Income</Text>
          <Text style={styles.pageSub}>Week of {format(weekStart, 'MMM d')} – {format(weekEnd, 'MMM d')}</Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAdding(true)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#d1fae5' }]}><Ionicons name="trending-up" size={18} color={colors.emerald} /></View>
            <Text style={styles.statValue}>{formatCurrency(thisWeekTotal)}</Text>
            <Text style={styles.statLabel}>This Week</Text>
            <Text style={styles.statSub}>{thisWeek.length} entries</Text>
          </View>
          <View style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: '#dbeafe' }]}><Ionicons name="cash" size={18} color={colors.blue} /></View>
            <Text style={styles.statValue}>{formatCurrency(allTotal)}</Text>
            <Text style={styles.statLabel}>All Time</Text>
            <Text style={styles.statSub}>{incomeEntries.length} entries</Text>
          </View>
        </View>

        {/* List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Income Entries</Text>
          {sorted.length === 0 ? (
            <Text style={styles.empty}>No income recorded yet</Text>
          ) : sorted.map((e) => (
            <View key={e.id} style={styles.entryRow}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.entryDesc}>{e.description}</Text>
                  {isThisWeekEntry(e.date) && (
                    <View style={styles.weekBadge}><Text style={styles.weekBadgeText}>This week</Text></View>
                  )}
                </View>
                <Text style={styles.entryMeta}>{e.source ? `${e.source} · ` : ''}{formatDate(e.date)}</Text>
              </View>
              <Text style={styles.entryAmt}>+{formatCurrency(e.amount)}</Text>
              <TouchableOpacity onPress={() => Alert.alert('Remove', `Remove "${e.description}"?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => removeIncomeEntry(e.id) }])}>
                <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={adding} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Income Entry</Text>
          <TouchableOpacity onPress={() => setAdding(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <IncomeForm onClose={() => setAdding(false)} />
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
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, alignItems: 'flex-start', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  statIcon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  statValue: { fontSize: font.xl, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: font.sm, fontWeight: '600', color: colors.text, marginTop: 2 },
  statSub: { fontSize: 11, color: colors.textMuted },
  section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  sectionTitle: { fontSize: font.base, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  entryRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  entryDesc: { fontSize: font.sm, fontWeight: '600', color: colors.text },
  entryMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  entryAmt: { fontSize: font.sm, fontWeight: '700', color: colors.emerald },
  weekBadge: { backgroundColor: colors.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  weekBadgeText: { fontSize: 10, color: colors.textMuted },
  empty: { fontSize: font.sm, color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
  formScroll: { padding: spacing.lg, paddingBottom: 40 },
  formRow: { marginBottom: spacing.md },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.base, color: colors.text, backgroundColor: colors.surface },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: font.lg, fontWeight: '700', color: colors.text },
});
