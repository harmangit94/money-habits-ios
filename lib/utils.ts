import { addWeeks, addMonths, addYears, differenceInDays, parseISO, isThisWeek } from 'date-fns';
import type { Bill, BillFrequency, CardColor } from '@/types';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency', currency: 'AUD', minimumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateString: string): string {
  const d = parseISO(dateString);
  return d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getNextDueDate(bill: Bill): Date {
  const last = parseISO(bill.lastPaidDate);
  switch (bill.frequency) {
    case 'weekly':    return addWeeks(last, 1);
    case 'bi-weekly': return addWeeks(last, 2);
    case 'monthly':   return addMonths(last, 1);
    case 'quarterly': return addMonths(last, 3);
    case 'yearly':    return addYears(last, 1);
  }
}

export function getDaysUntilDue(bill: Bill): number {
  return differenceInDays(getNextDueDate(bill), new Date());
}

export function isThisWeekEntry(dateString: string): boolean {
  return isThisWeek(parseISO(dateString), { weekStartsOn: 1 });
}

export function getCardGradient(color: CardColor): [string, string] {
  const map: Record<CardColor, [string, string]> = {
    blue:   ['#2563eb', '#1e3a8a'],
    purple: ['#9333ea', '#9d174d'],
    green:  ['#10b981', '#0f766e'],
    red:    ['#f43f5e', '#c2410c'],
    dark:   ['#374151', '#111827'],
    gold:   ['#eab308', '#b45309'],
  };
  return map[color] ?? map.blue;
}

export const CATEGORIES = [
  'Housing', 'Food', 'Transport', 'Entertainment',
  'Health', 'Shopping', 'Utilities', 'Personal', 'Other',
] as const;

export const CARD_COLORS: CardColor[] = ['blue', 'purple', 'green', 'red', 'dark', 'gold'];

export const BILL_FREQUENCIES: BillFrequency[] = [
  'weekly', 'bi-weekly', 'monthly', 'quarterly', 'yearly',
];
