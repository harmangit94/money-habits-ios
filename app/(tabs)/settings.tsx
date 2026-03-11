import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useBudgetStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { colors, spacing, radius, font } from '@/lib/theme';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const { creditCards, accounts, transactions, bills, incomeEntries, clearAllData, clearLocalState } = useBudgetStore();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const stats = [
    { label: 'Credit Cards', count: creditCards.length, icon: 'card', color: colors.rose },
    { label: 'Accounts', count: accounts.length, icon: 'wallet', color: colors.primary },
    { label: 'Transactions', count: transactions.length, icon: 'receipt', color: colors.blue },
    { label: 'Bills', count: bills.length, icon: 'calendar', color: colors.orange },
    { label: 'Income Entries', count: incomeEntries.length, icon: 'trending-up', color: colors.emerald },
  ];

  function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          clearLocalState();
          router.replace('/auth');
        },
      },
    ]);
  }

  function handleClearData() {
    Alert.alert(
      'Clear All Data',
      'This will permanently delete ALL your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Delete Everything',
          style: 'destructive',
          onPress: async () => {
            await clearAllData();
            Alert.alert('Done', 'All data has been cleared.');
          },
        },
      ]
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.pageHeader}>
        <Text style={styles.pageTitle}>Settings</Text>
        <Text style={styles.pageSub}>Preferences and data management</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 100 }}>
        {/* Data summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Summary</Text>
          <View style={styles.statsGrid}>
            {stats.map((s) => (
              <View key={s.label} style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: s.color + '20' }]}>
                  <Ionicons name={s.icon as any} size={18} color={s.color} />
                </View>
                <Text style={styles.statCount}>{s.count}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.row}>
            <Ionicons name="information-circle" size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>Data is synced to Supabase and shared between web and iOS apps.</Text>
          </View>
          <View style={[styles.row, { borderTopWidth: 0 }]}>
            <Ionicons name="globe" size={18} color={colors.textMuted} />
            <Text style={styles.rowText}>Currency: Australian Dollar (AUD)</Text>
          </View>
        </View>

        {/* Danger zone */}
        <View style={[styles.section, styles.dangerSection]}>
          <Text style={[styles.sectionTitle, { color: colors.rose }]}>Danger Zone</Text>
          <TouchableOpacity style={styles.dangerBtn} onPress={handleClearData}>
            <Ionicons name="trash" size={16} color={colors.rose} />
            <Text style={styles.dangerBtnText}>Clear All Data</Text>
          </TouchableOpacity>
        </View>

        {/* Sign out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out" size={18} color="#fff" />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  pageHeader: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border },
  pageTitle: { fontSize: font.xl, fontWeight: '800', color: colors.text },
  pageSub: { fontSize: font.sm, color: colors.textMuted, marginTop: 2 },
  section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
  dangerSection: { borderWidth: 1, borderColor: '#fecdd3' },
  sectionTitle: { fontSize: font.base, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statCard: { flex: 1, minWidth: '28%', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.md, padding: spacing.sm },
  statIcon: { width: 36, height: 36, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  statCount: { fontSize: font.xl, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 10, color: colors.textMuted, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
  rowText: { flex: 1, fontSize: font.sm, color: colors.textMuted, lineHeight: 20 },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: 12, borderRadius: radius.md, borderWidth: 1, borderColor: '#fecdd3', backgroundColor: '#fff1f2' },
  dangerBtnText: { fontSize: font.base, color: colors.rose, fontWeight: '600' },
  signOutBtn: { backgroundColor: colors.rose, borderRadius: radius.md, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  signOutText: { color: '#fff', fontWeight: '700', fontSize: font.base },
});
