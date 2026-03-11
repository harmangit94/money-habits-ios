import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, formatDate, CATEGORIES } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import type { TransactionCategory, Transaction } from '@/types';
import { Select } from '@/components/Select';

const VALID_CATS = new Set<string>(CATEGORIES);

function parseCsvText(text: string): { valid: Omit<Transaction, 'id'>[]; errors: string[] } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const start = lines[0]?.toLowerCase().includes('date') ? 1 : 0;
  const valid: Omit<Transaction, 'id'>[] = [];
  const errors: string[] = [];

  lines.slice(start).forEach((line, i) => {
    const cols = line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    const [date, description, amountStr, category, type] = cols;
    const rowNum = start + i + 1;
    const rowErrors: string[] = [];

    const parsedDate = new Date(date);
    if (!date || isNaN(parsedDate.getTime())) rowErrors.push('invalid date');
    const amount = parseFloat(amountStr);
    if (isNaN(amount) || amount <= 0) rowErrors.push('invalid amount');
    if (!VALID_CATS.has(category)) rowErrors.push(`unknown category`);
    const t = type?.toLowerCase();
    if (t !== 'expense' && t !== 'deposit') rowErrors.push('type must be expense or deposit');

    if (rowErrors.length > 0) {
      errors.push(`Row ${rowNum}: ${rowErrors.join(', ')}`);
    } else {
      valid.push({
        amount, description,
        date: parsedDate.toISOString(),
        category: category as TransactionCategory,
        type: t as 'expense' | 'deposit',
      });
    }
  });

  return { valid, errors };
}

function CsvImportModal({ onClose }: { onClose: () => void }) {
  const { addTransaction } = useBudgetStore();
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<ReturnType<typeof parseCsvText> | null>(null);

  function handlePreview() {
    if (!text.trim()) { Alert.alert('Error', 'Paste some CSV data first'); return; }
    setPreview(parseCsvText(text));
  }

  function handleImport() {
    if (!preview) return;
    preview.valid.forEach((tx) => addTransaction(tx));
    Alert.alert('Done', `Imported ${preview.valid.length} transaction${preview.valid.length !== 1 ? 's' : ''}`);
    onClose();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={csvStyles.hint}>Format: <Text style={{ fontWeight: '700' }}>date, description, amount, category, type</Text></Text>
        <Text style={csvStyles.hint}>Categories: {CATEGORIES.join(', ')}</Text>
        <Text style={[csvStyles.hint, { marginBottom: spacing.md }]}>Type: expense or deposit</Text>

        <Text style={csvStyles.label}>Paste CSV</Text>
        <TextInput
          style={csvStyles.textArea}
          multiline
          numberOfLines={8}
          value={text}
          onChangeText={setText}
          placeholder={"date,description,amount,category,type\n2024-01-15,Netflix,15.99,Entertainment,expense"}
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
        />

        {!preview ? (
          <TouchableOpacity style={csvStyles.btn} onPress={handlePreview}>
            <Text style={csvStyles.btnText}>Preview</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ gap: spacing.sm }}>
            <View style={csvStyles.summary}>
              <Text style={{ color: colors.emerald, fontWeight: '700' }}>✓ {preview.valid.length} valid</Text>
              {preview.errors.length > 0 && (
                <Text style={{ color: colors.rose, fontWeight: '700' }}>✗ {preview.errors.length} errors</Text>
              )}
            </View>
            {preview.errors.map((e, i) => (
              <Text key={i} style={csvStyles.errorText}>{e}</Text>
            ))}
            {preview.valid.slice(0, 10).map((r, i) => (
              <View key={i} style={csvStyles.previewRow}>
                <Text style={[csvStyles.previewType, { color: r.type === 'expense' ? colors.rose : colors.emerald }]}>{r.type}</Text>
                <Text style={csvStyles.previewDesc} numberOfLines={1}>{r.description}</Text>
                <Text style={csvStyles.previewAmt}>${r.amount.toFixed(2)}</Text>
              </View>
            ))}
            {preview.valid.length > 10 && <Text style={csvStyles.hint}>...and {preview.valid.length - 10} more</Text>}
            <TouchableOpacity style={[csvStyles.btn, { opacity: preview.valid.length === 0 ? 0.5 : 1 }]} onPress={handleImport} disabled={preview.valid.length === 0}>
              <Text style={csvStyles.btnText}>Import {preview.valid.length} Transactions</Text>
            </TouchableOpacity>
            <TouchableOpacity style={csvStyles.cancelBtn} onPress={() => setPreview(null)}>
              <Text style={csvStyles.cancelText}>Edit CSV</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const csvStyles = StyleSheet.create({
  hint: { fontSize: 11, color: colors.textMuted, marginBottom: 4 },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  textArea: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: 12, color: colors.text, backgroundColor: colors.surface, minHeight: 140, textAlignVertical: 'top', fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
  cancelBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, alignItems: 'center' },
  cancelText: { color: colors.textMuted, fontWeight: '600' },
  summary: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.sm },
  errorText: { fontSize: 11, color: colors.rose, backgroundColor: '#ffe4e6', padding: 6, borderRadius: radius.sm },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  previewType: { fontSize: 10, fontWeight: '700', width: 50 },
  previewDesc: { flex: 1, fontSize: 12, color: colors.text },
  previewAmt: { fontSize: 12, fontWeight: '700', color: colors.text },
});

type LinkType = 'none' | 'credit-card' | 'account';

function ExpenseForm({ onClose }: { onClose: () => void }) {
  const { addTransaction, creditCards, accounts } = useBudgetStore();
  const [type, setType]       = useState<'expense' | 'deposit'>('expense');
  const [desc, setDesc]       = useState('');
  const [amount, setAmount]   = useState('');
  const [date, setDate]       = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState<TransactionCategory>('Other');
  const [linkType, setLinkType] = useState<LinkType>('none');
  const [cardId, setCardId]   = useState('');
  const [accId, setAccId]     = useState('');

  function save() {
    const amt = parseFloat(amount);
    if (!desc || isNaN(amt) || amt <= 0) { Alert.alert('Error', 'Fill in required fields'); return; }
    addTransaction({
      description: desc, amount: amt,
      date: new Date(date).toISOString(),
      category, type,
      cardId: linkType === 'credit-card' && cardId ? cardId : undefined,
      accountId: linkType === 'account' && accId ? accId : undefined,
    });
    onClose();
  }

  const linkOptions = [
    { value: 'none', label: 'No account linked' },
    ...(creditCards.length > 0 ? [{ value: 'credit-card', label: 'Credit Card' }] : []),
    ...(accounts.length > 0 ? [{ value: 'account', label: 'Debit Account' }] : []),
  ];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        {/* Type toggle */}
        <View style={styles.typeToggle}>
          <TouchableOpacity style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]} onPress={() => setType('expense')}>
            <Text style={[styles.typeBtnText, type === 'expense' && styles.typeBtnTextActive]}>Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.typeBtn, type === 'deposit' && styles.typeBtnActive]} onPress={() => setType('deposit')}>
            <Text style={[styles.typeBtnText, type === 'deposit' && styles.typeBtnTextActive]}>Deposit / Payment</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Description *</Text>
          <TextInput style={styles.input} value={desc} onChangeText={setDesc} placeholder="e.g. Woolworths grocery run" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Amount (AUD) *</Text>
          <TextInput style={styles.input} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Date</Text>
          <TextInput style={styles.input} value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Category</Text>
          <Select options={CATEGORIES.map((c) => ({ value: c, label: c }))} value={category} onChange={(v) => setCategory(v as TransactionCategory)} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Account Type</Text>
          <Select options={linkOptions} value={linkType} onChange={(v) => { setLinkType(v as LinkType); setCardId(''); setAccId(''); }} />
        </View>
        {linkType === 'credit-card' && creditCards.length > 0 && (
          <View style={styles.formRow}><Text style={styles.label}>Select Credit Card</Text>
            <Select options={creditCards.map((c) => ({ value: c.id, label: c.name }))} value={cardId} onChange={setCardId} placeholder="Choose a card" />
          </View>
        )}
        {linkType === 'account' && accounts.length > 0 && (
          <View style={styles.formRow}><Text style={styles.label}>Select Account</Text>
            <Select options={accounts.map((a) => ({ value: a.id, label: a.name }))} value={accId} onChange={setAccId} placeholder="Choose an account" />
          </View>
        )}
        <TouchableOpacity style={styles.btn} onPress={save}>
          <Text style={styles.btnText}>Add {type === 'expense' ? 'Expense' : 'Deposit'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export default function ExpensesScreen() {
  const { transactions, removeTransaction, creditCards, accounts } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const [adding, setAdding]     = useState(false);
  const [importing, setImporting] = useState(false);
  const [typeFilter, setTypeF]  = useState<'all' | 'expense' | 'deposit'>('all');
  const [catFilter, setCatF]   = useState<'all' | TransactionCategory>('all');

  const getLinkedLabel = (t: Transaction) => {
    if (t.cardId) { const c = creditCards.find((c) => c.id === t.cardId); return c ? `CC: ${c.name}` : null; }
    if (t.accountId) { const a = accounts.find((a) => a.id === t.accountId); return a ? `Acc: ${a.name}` : null; }
    return null;
  };

  const filtered = [...transactions]
    .filter((t) => typeFilter === 'all' || t.type === typeFilter)
    .filter((t) => catFilter === 'all' || t.category === catFilter)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalExp = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const totalDep = filtered.filter((t) => t.type === 'deposit').reduce((s, t) => s + t.amount, 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Expenses</Text>
          <Text style={styles.pageSub}>{transactions.length} total</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]} onPress={() => setImporting(true)}>
            <Ionicons name="cloud-upload-outline" size={18} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.addBtn} onPress={() => setAdding(true)}>
            <Ionicons name="add" size={20} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter bar */}
      <View style={styles.filterBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {(['all', 'expense', 'deposit'] as const).map((f) => (
            <TouchableOpacity key={f} style={[styles.filterChip, typeFilter === f && styles.filterChipActive]} onPress={() => setTypeF(f)}>
              <Text style={[styles.filterChipText, typeFilter === f && styles.filterChipTextActive]}>
                {f === 'all' ? 'All' : f === 'expense' ? 'Expenses' : 'Deposits'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
        <View style={styles.totals}>
          <Text style={[styles.totalText, { color: colors.rose }]}>−{formatCurrency(totalExp)}</Text>
          <Text style={[styles.totalText, { color: colors.emerald }]}>+{formatCurrency(totalDep)}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={colors.textMuted} style={{ opacity: 0.3 }} />
            <Text style={styles.emptyText}>No expenses found</Text>
          </View>
        ) : filtered.map((t) => {
          const linked = getLinkedLabel(t);
          return (
            <View key={t.id} style={styles.txRow}>
              <Ionicons
                name={t.type === 'expense' ? 'arrow-up-circle' : 'arrow-down-circle'}
                size={20} color={t.type === 'expense' ? colors.rose : colors.emerald}
              />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <Text style={styles.txDesc}>{t.description}</Text>
                  <View style={styles.badge}><Text style={styles.badgeText}>{t.category}</Text></View>
                  {linked && <View style={[styles.badge, { backgroundColor: '#e0e7ff' }]}><Text style={[styles.badgeText, { color: colors.primary }]}>{linked}</Text></View>}
                </View>
                <Text style={styles.txMeta}>{formatDate(t.date)}</Text>
              </View>
              <Text style={[styles.txAmt, { color: t.type === 'expense' ? colors.rose : colors.emerald }]}>
                {t.type === 'expense' ? '−' : '+'}{formatCurrency(t.amount)}
              </Text>
              <TouchableOpacity onPress={() => Alert.alert('Remove', `Remove "${t.description}"?`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Remove', style: 'destructive', onPress: () => removeTransaction(t.id) }])}>
                <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>

      <Modal visible={adding} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Expense</Text>
          <TouchableOpacity onPress={() => setAdding(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <ExpenseForm onClose={() => setAdding(false)} />
      </Modal>

      <Modal visible={importing} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Import CSV</Text>
          <TouchableOpacity onPress={() => setImporting(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <CsvImportModal onClose={() => setImporting(false)} />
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
  filterBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border, gap: spacing.sm },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.surface },
  filterChipActive: { backgroundColor: colors.primary },
  filterChipText: { fontSize: font.sm, color: colors.textMuted, fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },
  totals: { marginLeft: 'auto', flexDirection: 'row', gap: 8 },
  totalText: { fontSize: font.sm, fontWeight: '700' },
  txRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.card },
  txDesc: { fontSize: font.sm, fontWeight: '600', color: colors.text },
  txMeta: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  txAmt: { fontSize: font.sm, fontWeight: '700' },
  badge: { backgroundColor: colors.surface, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  badgeText: { fontSize: 10, color: colors.textMuted },
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: spacing.md },
  emptyText: { fontSize: font.base, color: colors.textMuted },
  formScroll: { padding: spacing.lg, paddingBottom: 40 },
  typeToggle: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  typeBtn: { flex: 1, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  typeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeBtnText: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted },
  typeBtnTextActive: { color: '#fff' },
  formRow: { marginBottom: spacing.md },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.base, color: colors.text, backgroundColor: colors.surface },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: font.lg, fontWeight: '700', color: colors.text },
});
