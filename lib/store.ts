import { create } from 'zustand';
import { supabase } from './supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CreditCard, Account, Transaction, Bill, IncomeEntry } from '@/types';

const BUDGET_KEY = 'weekly_budget';

const uid = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

const toCard = (r: any): CreditCard => ({
  id: r.id, name: r.name, balance: r.balance,
  limit: r.credit_limit, color: r.color, lastFour: r.last_four ?? undefined,
});
const toAccount = (r: any): Account => ({
  id: r.id, name: r.name, balance: r.balance,
  accountType: r.account_type, color: r.color,
});
const toTx = (r: any): Transaction => ({
  id: r.id, cardId: r.card_id ?? undefined, accountId: r.account_id ?? undefined,
  amount: r.amount, description: r.description, date: r.date,
  category: r.category, type: r.type,
});
const toBill = (r: any): Bill => ({
  id: r.id, name: r.name, amount: r.amount,
  lastPaidDate: r.last_paid_date, frequency: r.frequency, category: r.category,
  cardId: r.card_id ?? undefined, accountId: r.account_id ?? undefined,
});
const toIncome = (r: any): IncomeEntry => ({
  id: r.id, amount: r.amount, description: r.description,
  date: r.date, source: r.source ?? '',
});

interface BudgetStore {
  creditCards: CreditCard[];
  accounts: Account[];
  transactions: Transaction[];
  bills: Bill[];
  incomeEntries: IncomeEntry[];
  userId: string | null;
  loading: boolean;
  weeklyBudget: number | null;

  setUserId: (id: string | null) => void;
  loadFromSupabase: (userId: string) => Promise<void>;
  clearLocalState: () => void;
  loadWeeklyBudget: () => Promise<void>;
  setWeeklyBudget: (amount: number | null) => Promise<void>;

  addCreditCard: (card: Omit<CreditCard, 'id'>) => void;
  updateCreditCard: (id: string, updates: Partial<Omit<CreditCard, 'id'>>) => void;
  removeCreditCard: (id: string) => void;

  addAccount: (account: Omit<Account, 'id'>) => void;
  updateAccount: (id: string, updates: Partial<Omit<Account, 'id'>>) => void;
  removeAccount: (id: string) => void;

  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  removeTransaction: (id: string) => void;

  addBill: (bill: Omit<Bill, 'id'>) => void;
  updateBill: (id: string, updates: Partial<Omit<Bill, 'id'>>) => void;
  removeBill: (id: string) => void;
  markBillAsPaid: (id: string) => void;

  addIncomeEntry: (entry: Omit<IncomeEntry, 'id'>) => void;
  removeIncomeEntry: (id: string) => void;

  clearAllData: () => Promise<void>;
}

export const useBudgetStore = create<BudgetStore>()((set, get) => ({
  creditCards: [], accounts: [], transactions: [], bills: [], incomeEntries: [],
  userId: null, loading: false, weeklyBudget: null,

  setUserId: (id) => set({ userId: id }),

  clearLocalState: () => set({
    creditCards: [], accounts: [], transactions: [], bills: [], incomeEntries: [], userId: null,
  }),

  loadWeeklyBudget: async () => {
    const raw = await AsyncStorage.getItem(BUDGET_KEY);
    set({ weeklyBudget: raw ? parseFloat(raw) : null });
  },

  setWeeklyBudget: async (amount) => {
    if (amount === null) {
      await AsyncStorage.removeItem(BUDGET_KEY);
    } else {
      await AsyncStorage.setItem(BUDGET_KEY, String(amount));
    }
    set({ weeklyBudget: amount });
  },

  loadFromSupabase: async (userId) => {
    set({ loading: true, userId });
    const [cards, accs, txns, billsRes, incomeRes] = await Promise.all([
      supabase.from('credit_cards').select('*').eq('user_id', userId).order('created_at'),
      supabase.from('accounts').select('*').eq('user_id', userId).order('created_at'),
      supabase.from('transactions').select('*').eq('user_id', userId).order('date', { ascending: false }),
      supabase.from('bills').select('*').eq('user_id', userId).order('created_at'),
      supabase.from('income_entries').select('*').eq('user_id', userId).order('date', { ascending: false }),
    ]);
    set({
      creditCards:   (cards.data    ?? []).map(toCard),
      accounts:      (accs.data     ?? []).map(toAccount),
      transactions:  (txns.data     ?? []).map(toTx),
      bills:         (billsRes.data ?? []).map(toBill),
      incomeEntries: (incomeRes.data ?? []).map(toIncome),
      loading: false,
    });
  },

  addCreditCard: (card) => {
    const id = uid();
    set((s) => ({ creditCards: [...s.creditCards, { ...card, id }] }));
    const uid_ = get().userId;
    if (uid_) supabase.from('credit_cards').insert({ id, user_id: uid_, name: card.name, balance: card.balance, credit_limit: card.limit, color: card.color, last_four: card.lastFour ?? null }).then(() => {});
  },

  updateCreditCard: (id, updates) => {
    set((s) => ({ creditCards: s.creditCards.map((c) => c.id === id ? { ...c, ...updates } : c) }));
    const db: any = {};
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.balance !== undefined) db.balance = updates.balance;
    if (updates.limit !== undefined) db.credit_limit = updates.limit;
    if (updates.color !== undefined) db.color = updates.color;
    if (updates.lastFour !== undefined) db.last_four = updates.lastFour ?? null;
    supabase.from('credit_cards').update(db).eq('id', id).then(() => {});
  },

  removeCreditCard: (id) => {
    set((s) => ({ creditCards: s.creditCards.filter((c) => c.id !== id), transactions: s.transactions.filter((t) => t.cardId !== id) }));
    supabase.from('credit_cards').delete().eq('id', id).then(() => {});
  },

  addAccount: (account) => {
    const id = uid();
    set((s) => ({ accounts: [...s.accounts, { ...account, id }] }));
    const uid_ = get().userId;
    if (uid_) supabase.from('accounts').insert({ id, user_id: uid_, name: account.name, balance: account.balance, account_type: account.accountType, color: account.color }).then(() => {});
  },

  updateAccount: (id, updates) => {
    set((s) => ({ accounts: s.accounts.map((a) => a.id === id ? { ...a, ...updates } : a) }));
    const db: any = {};
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.balance !== undefined) db.balance = updates.balance;
    if (updates.accountType !== undefined) db.account_type = updates.accountType;
    if (updates.color !== undefined) db.color = updates.color;
    supabase.from('accounts').update(db).eq('id', id).then(() => {});
  },

  removeAccount: (id) => {
    set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id), transactions: s.transactions.filter((t) => t.accountId !== id) }));
    supabase.from('accounts').delete().eq('id', id).then(() => {});
  },

  addTransaction: (transaction) => {
    const id = uid();
    set((s) => {
      let cards = s.creditCards;
      let accs = s.accounts;
      if (transaction.cardId) {
        cards = s.creditCards.map((c) => c.id === transaction.cardId
          ? { ...c, balance: Math.max(0, c.balance + (transaction.type === 'expense' ? transaction.amount : -transaction.amount)) }
          : c);
      }
      if (transaction.accountId) {
        accs = s.accounts.map((a) => a.id === transaction.accountId
          ? { ...a, balance: Math.max(0, a.balance + (transaction.type === 'expense' ? -transaction.amount : transaction.amount)) }
          : a);
      }
      return { transactions: [{ ...transaction, id }, ...s.transactions], creditCards: cards, accounts: accs };
    });
    const uid_ = get().userId;
    if (uid_) {
      supabase.from('transactions').insert({ id, user_id: uid_, card_id: transaction.cardId ?? null, account_id: transaction.accountId ?? null, amount: transaction.amount, description: transaction.description, date: transaction.date, category: transaction.category, type: transaction.type }).then(() => {});
      if (transaction.cardId) {
        const c = get().creditCards.find((c) => c.id === transaction.cardId);
        if (c) supabase.from('credit_cards').update({ balance: c.balance }).eq('id', transaction.cardId).then(() => {});
      }
      if (transaction.accountId) {
        const a = get().accounts.find((a) => a.id === transaction.accountId);
        if (a) supabase.from('accounts').update({ balance: a.balance }).eq('id', transaction.accountId).then(() => {});
      }
    }
  },

  removeTransaction: (id) => {
    const tx = get().transactions.find((t) => t.id === id);
    set((s) => {
      let cards = s.creditCards;
      let accs = s.accounts;
      if (tx?.cardId) cards = s.creditCards.map((c) => c.id === tx.cardId ? { ...c, balance: Math.max(0, c.balance + (tx.type === 'expense' ? -tx.amount : tx.amount)) } : c);
      if (tx?.accountId) accs = s.accounts.map((a) => a.id === tx.accountId ? { ...a, balance: Math.max(0, a.balance + (tx.type === 'expense' ? tx.amount : -tx.amount)) } : a);
      return { transactions: s.transactions.filter((t) => t.id !== id), creditCards: cards, accounts: accs };
    });
    supabase.from('transactions').delete().eq('id', id).then(() => {});
    if (tx?.cardId) { const c = get().creditCards.find((c) => c.id === tx.cardId); if (c) supabase.from('credit_cards').update({ balance: c.balance }).eq('id', tx.cardId).then(() => {}); }
    if (tx?.accountId) { const a = get().accounts.find((a) => a.id === tx.accountId); if (a) supabase.from('accounts').update({ balance: a.balance }).eq('id', tx.accountId).then(() => {}); }
  },

  addBill: (bill) => {
    const id = uid();
    set((s) => ({ bills: [...s.bills, { ...bill, id }] }));
    const uid_ = get().userId;
    if (uid_) supabase.from('bills').insert({ id, user_id: uid_, name: bill.name, amount: bill.amount, last_paid_date: bill.lastPaidDate, frequency: bill.frequency, category: bill.category, card_id: bill.cardId ?? null, account_id: bill.accountId ?? null }).then(() => {});
  },

  updateBill: (id, updates) => {
    set((s) => ({ bills: s.bills.map((b) => b.id === id ? { ...b, ...updates } : b) }));
    const db: any = {};
    if (updates.name !== undefined) db.name = updates.name;
    if (updates.amount !== undefined) db.amount = updates.amount;
    if (updates.lastPaidDate !== undefined) db.last_paid_date = updates.lastPaidDate;
    if (updates.frequency !== undefined) db.frequency = updates.frequency;
    if (updates.category !== undefined) db.category = updates.category;
    if (updates.cardId !== undefined) db.card_id = updates.cardId ?? null;
    if (updates.accountId !== undefined) db.account_id = updates.accountId ?? null;
    supabase.from('bills').update(db).eq('id', id).then(() => {});
  },

  removeBill: (id) => {
    set((s) => ({ bills: s.bills.filter((b) => b.id !== id) }));
    supabase.from('bills').delete().eq('id', id).then(() => {});
  },

  markBillAsPaid: (id) => {
    const now = new Date().toISOString();
    const bill = get().bills.find((b) => b.id === id);
    set((s) => ({ bills: s.bills.map((b) => b.id === id ? { ...b, lastPaidDate: now } : b) }));
    supabase.from('bills').update({ last_paid_date: now }).eq('id', id).then(() => {});
    if (bill && (bill.cardId || bill.accountId)) {
      get().addTransaction({
        amount: bill.amount,
        description: `Bill: ${bill.name}`,
        date: now,
        category: bill.category,
        type: 'expense',
        cardId: bill.cardId,
        accountId: bill.accountId,
      });
    }
  },

  addIncomeEntry: (entry) => {
    const id = uid();
    set((s) => ({ incomeEntries: [{ ...entry, id }, ...s.incomeEntries] }));
    const uid_ = get().userId;
    if (uid_) supabase.from('income_entries').insert({ id, user_id: uid_, amount: entry.amount, description: entry.description, date: entry.date, source: entry.source }).then(() => {});
  },

  removeIncomeEntry: (id) => {
    set((s) => ({ incomeEntries: s.incomeEntries.filter((e) => e.id !== id) }));
    supabase.from('income_entries').delete().eq('id', id).then(() => {});
  },

  clearAllData: async () => {
    const uid_ = get().userId;
    if (uid_) await Promise.all([
      supabase.from('transactions').delete().eq('user_id', uid_),
      supabase.from('bills').delete().eq('user_id', uid_),
      supabase.from('income_entries').delete().eq('user_id', uid_),
      supabase.from('credit_cards').delete().eq('user_id', uid_),
      supabase.from('accounts').delete().eq('user_id', uid_),
    ]);
    set({ creditCards: [], accounts: [], transactions: [], bills: [], incomeEntries: [] });
  },
}));
