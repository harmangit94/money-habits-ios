import { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, getCardGradient, CARD_COLORS, formatDate } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import type { Account, AccountType, CardColor } from '@/types';
import { Select } from '@/components/Select';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'checking', label: 'Checking' },
  { value: 'savings', label: 'Savings' },
  { value: 'cash', label: 'Cash' },
];

function AccountForm({ account, onClose }: { account?: Account; onClose: () => void }) {
  const { addAccount, updateAccount } = useBudgetStore();
  const [name, setName]           = useState(account?.name ?? '');
  const [balance, setBalance]     = useState(account ? String(account.balance) : '');
  const [accType, setAccType]     = useState<AccountType>(account?.accountType ?? 'checking');
  const [color, setColor]         = useState<CardColor>(account?.color ?? 'blue');

  function save() {
    const bal = parseFloat(balance);
    if (!name) { Alert.alert('Error', 'Account name required'); return; }
    if (isNaN(bal) || bal < 0) { Alert.alert('Error', 'Balance must be valid'); return; }
    if (account) updateAccount(account.id, { name, balance: bal, accountType: accType, color });
    else addAccount({ name, balance: bal, accountType: accType, color });
    onClose();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formRow}><Text style={styles.label}>Account Name *</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Everyday Account" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Current Balance (AUD)</Text>
          <TextInput style={styles.input} value={balance} onChangeText={setBalance} keyboardType="decimal-pad" placeholder="0.00" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Account Type</Text>
          <Select options={ACCOUNT_TYPES} value={accType} onChange={(v) => setAccType(v as AccountType)} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Color</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {CARD_COLORS.map((c) => (
              <TouchableOpacity key={c} onPress={() => setColor(c)} style={[styles.colorDot, color === c && styles.colorDotActive]}>
                <LinearGradient colors={getCardGradient(c)} style={{ flex: 1, borderRadius: 16 }} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
        <TouchableOpacity style={styles.btn} onPress={save}>
          <Text style={styles.btnText}>{account ? 'Save Changes' : 'Add Account'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function AccountItem({ account }: { account: Account }) {
  const { removeAccount, transactions } = useBudgetStore();
  const [editing, setEditing] = useState(false);
  const typeLabel = ACCOUNT_TYPES.find((t) => t.value === account.accountType)?.label ?? account.accountType;
  const recent = transactions.filter((t) => t.accountId === account.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);

  function confirmDelete() {
    Alert.alert('Delete Account', `Delete "${account.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removeAccount(account.id) },
    ]);
  }

  return (
    <View style={styles.accountContainer}>
      <LinearGradient colors={getCardGradient(account.color)} style={styles.accountCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.accountCardTop}>
          <View>
            <Text style={styles.accountTypeLabel}>{typeLabel} Account</Text>
            <Text style={styles.accountName}>{account.name}</Text>
          </View>
          <Ionicons name="wallet" size={24} color="rgba(255,255,255,0.5)" />
        </View>
        <Text style={styles.accountBalanceLabel}>Balance</Text>
        <Text style={styles.accountBalance}>{formatCurrency(account.balance)}</Text>
      </LinearGradient>
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setEditing(true)}>
          <Ionicons name="pencil" size={14} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Edit Account</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={confirmDelete}>
          <Ionicons name="trash" size={14} color={colors.rose} />
          <Text style={[styles.actionText, { color: colors.rose }]}>Delete Account</Text>
        </TouchableOpacity>
      </View>
      {recent.length > 0 && (
        <View style={styles.recentWrap}>
          <Text style={styles.recentTitle}>Recent Transactions</Text>
          {recent.map((t) => (
            <View key={t.id} style={styles.recentRow}>
              <Ionicons name={t.type === 'expense' ? 'arrow-up-circle' : 'arrow-down-circle'} size={14} color={t.type === 'expense' ? colors.rose : colors.emerald} />
              <Text style={styles.recentDesc} numberOfLines={1}>{t.description}</Text>
              <Text style={[styles.recentAmt, { color: t.type === 'expense' ? colors.rose : colors.emerald }]}>
                {t.type === 'expense' ? '−' : '+'}{formatCurrency(t.amount)}
              </Text>
            </View>
          ))}
        </View>
      )}
      <Modal visible={editing} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Edit Account</Text>
          <TouchableOpacity onPress={() => setEditing(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <AccountForm account={account} onClose={() => setEditing(false)} />
      </Modal>
    </View>
  );
}

export default function AccountsScreen() {
  const { accounts } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Accounts</Text>
          {accounts.length > 0 && <Text style={styles.pageSub}>Total: <Text style={{ color: colors.emerald }}>{formatCurrency(totalBalance)}</Text></Text>}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAdding(true)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        {accounts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={48} color={colors.textMuted} style={{ opacity: 0.3 }} />
            <Text style={styles.emptyText}>No accounts yet</Text>
            <TouchableOpacity style={styles.btn} onPress={() => setAdding(true)}>
              <Text style={styles.btnText}>Add Account</Text>
            </TouchableOpacity>
          </View>
        ) : accounts.map((a) => <AccountItem key={a.id} account={a} />)}
      </ScrollView>
      <Modal visible={adding} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Account</Text>
          <TouchableOpacity onPress={() => setAdding(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <AccountForm onClose={() => setAdding(false)} />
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
  accountContainer: { backgroundColor: colors.card, borderRadius: radius.xl, marginBottom: spacing.md, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  accountCard: { padding: spacing.lg },
  accountCardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  accountTypeLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 },
  accountName: { color: '#fff', fontSize: font.lg, fontWeight: '700', marginTop: 2 },
  accountBalanceLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10 },
  accountBalance: { color: '#fff', fontSize: font.xxl, fontWeight: '800', marginTop: 2 },
  actions: { flexDirection: 'row', padding: spacing.sm, gap: spacing.sm },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  deleteBtn: { borderColor: '#fecdd3' },
  actionText: { fontSize: font.sm, fontWeight: '600' },
  recentWrap: { padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  recentTitle: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginBottom: spacing.sm },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  recentDesc: { flex: 1, fontSize: font.sm, color: colors.text },
  recentAmt: { fontSize: font.sm, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: spacing.md },
  emptyText: { fontSize: font.base, color: colors.textMuted },
  formScroll: { padding: spacing.lg, paddingBottom: 40 },
  formRow: { marginBottom: spacing.md },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.base, color: colors.text, backgroundColor: colors.surface },
  colorDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  colorDotActive: { borderColor: colors.primary, transform: [{ scale: 1.15 }] },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: font.lg, fontWeight: '700', color: colors.text },
});
