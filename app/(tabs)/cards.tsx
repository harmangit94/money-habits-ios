import { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Alert, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '@/lib/store';
import { formatCurrency, getCardGradient, CARD_COLORS, formatDate } from '@/lib/utils';
import { colors, spacing, radius, font } from '@/lib/theme';
import type { CreditCard, CardColor } from '@/types';

function ColorPicker({ value, onChange }: { value: CardColor; onChange: (c: CardColor) => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {CARD_COLORS.map((c) => (
        <TouchableOpacity
          key={c}
          onPress={() => onChange(c)}
          style={[styles.colorDot, value === c && styles.colorDotActive]}
        >
          <LinearGradient colors={getCardGradient(c)} style={{ flex: 1, borderRadius: 16 }} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

function CardForm({ card, onClose }: { card?: CreditCard; onClose: () => void }) {
  const { addCreditCard, updateCreditCard } = useBudgetStore();
  const [name, setName]   = useState(card?.name ?? '');
  const [limit, setLimit] = useState(card ? String(card.limit) : '');
  const [avail, setAvail] = useState(card ? String(Math.max(0, card.limit - card.balance)) : '');
  const [color, setColor] = useState<CardColor>(card?.color ?? 'blue');
  const [last4, setLast4] = useState(card?.lastFour ?? '');

  function save() {
    const lim = parseFloat(limit);
    const av = parseFloat(avail);
    if (!name || isNaN(lim) || lim <= 0) { Alert.alert('Error', 'Name and limit are required'); return; }
    if (isNaN(av) || av < 0) { Alert.alert('Error', 'Available credit must be valid'); return; }
    const balance = Math.max(0, lim - av);
    if (card) updateCreditCard(card.id, { name, balance, limit: lim, color, lastFour: last4 || undefined });
    else addCreditCard({ name, balance, limit: lim, color, lastFour: last4 || undefined });
    onClose();
  }

  const lim = parseFloat(limit), av = parseFloat(avail);
  const computed = !isNaN(lim) && !isNaN(av) ? Math.max(0, lim - av) : null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.formScroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formRow}><Text style={styles.label}>Card Name *</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. ANZ Visa" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Credit Limit *</Text>
          <TextInput style={styles.input} value={limit} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="5000" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Available Credit *</Text>
          <TextInput style={styles.input} value={avail} onChangeText={setAvail} keyboardType="decimal-pad" placeholder="3200" placeholderTextColor={colors.textMuted} />
          {computed !== null && <Text style={styles.hint}>Balance owed: {formatCurrency(computed)}</Text>}
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Last 4 Digits (optional)</Text>
          <TextInput style={styles.input} value={last4} onChangeText={setLast4} keyboardType="number-pad" maxLength={4} placeholder="1234" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={styles.formRow}><Text style={styles.label}>Card Color</Text>
          <ColorPicker value={color} onChange={setColor} />
        </View>
        <TouchableOpacity style={styles.btn} onPress={save}>
          <Text style={styles.btnText}>{card ? 'Save Changes' : 'Add Card'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CardItem({ card }: { card: CreditCard }) {
  const { removeCreditCard, transactions } = useBudgetStore();
  const [editing, setEditing] = useState(false);
  const available = Math.max(0, card.limit - card.balance);
  const remainPct = card.limit > 0 ? (available / card.limit) * 100 : 0;
  const recent = transactions.filter((t) => t.cardId === card.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 3);

  function confirmDelete() {
    Alert.alert('Delete Credit Card', `Delete "${card.name}"? This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete Card', style: 'destructive', onPress: () => removeCreditCard(card.id) },
    ]);
  }

  return (
    <View style={styles.cardContainer}>
      {/* Visual card */}
      <LinearGradient colors={getCardGradient(card.color)} style={styles.visualCard} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>
        <View style={styles.visualCardTop}>
          <View>
            <Text style={styles.cardTypeLabel}>Credit Card</Text>
            <Text style={styles.cardName}>{card.name}</Text>
            {card.lastFour && <Text style={styles.cardLast4}>•••• {card.lastFour}</Text>}
          </View>
          <View style={styles.ringWrap}>
            <Text style={styles.ringPct}>{Math.round(remainPct)}%</Text>
            <Text style={styles.ringLabel}>left</Text>
          </View>
        </View>
        <View style={styles.cardStats}>
          <View>
            <Text style={styles.statLabel}>Balance Owed</Text>
            <Text style={styles.statValue}>{formatCurrency(card.balance)}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Available</Text>
            <Text style={styles.statValue}>{formatCurrency(available)}</Text>
          </View>
          <View>
            <Text style={styles.statLabel}>Limit</Text>
            <Text style={styles.statValue}>{formatCurrency(card.limit)}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => setEditing(true)}>
          <Ionicons name="pencil" size={14} color={colors.primary} />
          <Text style={[styles.actionText, { color: colors.primary }]}>Edit Card</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={confirmDelete}>
          <Ionicons name="trash" size={14} color={colors.rose} />
          <Text style={[styles.actionText, { color: colors.rose }]}>Delete Card</Text>
        </TouchableOpacity>
      </View>

      {/* Recent */}
      {recent.length > 0 && (
        <View style={styles.recentWrap}>
          <Text style={styles.recentTitle}>Recent Expenses</Text>
          {recent.map((t) => (
            <View key={t.id} style={styles.recentRow}>
              <Ionicons name={t.type === 'expense' ? 'arrow-up-circle' : 'arrow-down-circle'} size={14} color={t.type === 'expense' ? colors.rose : colors.emerald} />
              <Text style={styles.recentDesc} numberOfLines={1}>{t.description}</Text>
              <Text style={styles.recentDate}>{formatDate(t.date)}</Text>
              <Text style={[styles.recentAmt, { color: t.type === 'expense' ? colors.rose : colors.emerald }]}>
                {t.type === 'expense' ? '−' : '+'}{formatCurrency(t.amount)}
              </Text>
            </View>
          ))}
        </View>
      )}

      <Modal visible={editing} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Edit Card</Text>
          <TouchableOpacity onPress={() => setEditing(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <CardForm card={card} onClose={() => setEditing(false)} />
      </Modal>
    </View>
  );
}

export default function CardsScreen() {
  const { creditCards } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);

  const totalBalance = creditCards.reduce((s, c) => s + c.balance, 0);
  const totalAvailable = creditCards.reduce((s, c) => s + Math.max(0, c.limit - c.balance), 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <View>
          <Text style={styles.pageTitle}>Credit Cards</Text>
          {creditCards.length > 0 && (
            <Text style={styles.pageSub}>
              Owed: <Text style={{ color: colors.rose }}>{formatCurrency(totalBalance)}</Text>
              {'  '}Available: <Text style={{ color: colors.emerald }}>{formatCurrency(totalAvailable)}</Text>
            </Text>
          )}
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={() => setAdding(true)}>
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        {creditCards.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={48} color={colors.textMuted} style={{ opacity: 0.3 }} />
            <Text style={styles.emptyText}>No credit cards yet</Text>
            <TouchableOpacity style={styles.btn} onPress={() => setAdding(true)}>
              <Text style={styles.btnText}>Add Card</Text>
            </TouchableOpacity>
          </View>
        ) : (
          creditCards.map((c) => <CardItem key={c.id} card={c} />)
        )}
      </ScrollView>

      <Modal visible={adding} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Add Credit Card</Text>
          <TouchableOpacity onPress={() => setAdding(false)}><Ionicons name="close" size={24} color={colors.text} /></TouchableOpacity>
        </View>
        <CardForm onClose={() => setAdding(false)} />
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
  cardContainer: { backgroundColor: colors.card, borderRadius: radius.xl, marginBottom: spacing.md, overflow: 'hidden', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 12, elevation: 3 },
  visualCard: { padding: spacing.lg, minHeight: 160 },
  visualCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg },
  cardTypeLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10, letterSpacing: 1, textTransform: 'uppercase' },
  cardName: { color: '#fff', fontSize: font.lg, fontWeight: '700', marginTop: 2 },
  cardLast4: { color: 'rgba(255,255,255,0.6)', fontSize: font.sm, marginTop: 2 },
  ringWrap: { alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 40, width: 64, height: 64, justifyContent: 'center' },
  ringPct: { color: '#fff', fontSize: font.base, fontWeight: '800' },
  ringLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 9 },
  cardStats: { flexDirection: 'row', gap: spacing.lg },
  statLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 10 },
  statValue: { color: '#fff', fontSize: font.base, fontWeight: '700', marginTop: 2 },
  actions: { flexDirection: 'row', padding: spacing.sm, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: 10, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  deleteBtn: { borderColor: '#fecdd3' },
  actionText: { fontSize: font.sm, fontWeight: '600' },
  recentWrap: { padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  recentTitle: { fontSize: 11, fontWeight: '600', color: colors.textMuted, marginBottom: spacing.sm },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  recentDesc: { flex: 1, fontSize: font.sm, color: colors.text },
  recentDate: { fontSize: 11, color: colors.textMuted },
  recentAmt: { fontSize: font.sm, fontWeight: '700' },
  emptyState: { alignItems: 'center', paddingVertical: 60, gap: spacing.md },
  emptyText: { fontSize: font.base, color: colors.textMuted },
  formScroll: { padding: spacing.lg, paddingBottom: 40 },
  formRow: { marginBottom: spacing.md },
  label: { fontSize: font.sm, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, fontSize: font.base, color: colors.text, backgroundColor: colors.surface },
  hint: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
  colorDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  colorDotActive: { borderColor: colors.primary, transform: [{ scale: 1.15 }] },
  btn: { backgroundColor: colors.primary, borderRadius: radius.md, padding: 14, alignItems: 'center', marginTop: spacing.sm },
  btnText: { color: '#fff', fontWeight: '700', fontSize: font.base },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: font.lg, fontWeight: '700', color: colors.text },
});
