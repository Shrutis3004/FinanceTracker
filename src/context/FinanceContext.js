import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
// eslint-disable-next-line no-unused-vars
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@finance/transactions';
const FinanceContext = createContext(null);

export function FinanceProvider({ children }) {
  const [transactions, setTransactions] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setTransactions(JSON.parse(raw));
      } catch {}
      setLoaded(true);
    })();
  }, []);

  const persist = useCallback(async (next) => {
    setTransactions(next);
    try { await AsyncStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  }, []);

  const addTransaction = useCallback((tx) => {
    const item = { id: Date.now().toString() + Math.random().toString(36).slice(2, 6), ...tx };
    persist([item, ...transactions]);
  }, [transactions, persist]);

  const deleteTransaction = useCallback((id) => {
    persist(transactions.filter((t) => t.id !== id));
  }, [transactions, persist]);

  const clearAll = useCallback(() => persist([]), [persist]);

  const deleteAllIncome = useCallback(() => {
    persist(transactions.filter((t) => t.type !== 'income'));
  }, [transactions, persist]);

  // Replace ONLY the income for the month of `dateIso` (or current month if not given)
  const replaceIncome = useCallback((amount, dateIso) => {
    const d = dateIso ? new Date(dateIso) : new Date();
    const tm = d.getMonth();
    const ty = d.getFullYear();
    const remaining = transactions.filter((t) => {
      if (t.type !== 'income') return true;
      const td = new Date(t.date);
      return !(td.getMonth() === tm && td.getFullYear() === ty);
    });
    const newIncome = {
      id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
      type: 'income',
      period: 'Monthly',
      amount: Number(amount),
      category: 'salary',
      note: '',
      date: d.toISOString(),
    };
    persist([newIncome, ...remaining]);
  }, [transactions, persist]);

  // Archive every remaining expense (used when the last income/card is deleted)
  const archiveAllExpenses = useCallback(() => {
    persist(transactions.map((t) => {
      if (t.type === 'expense' && !t.archived) return { ...t, archived: true };
      return t;
    }));
  }, [transactions, persist]);

  // Archive all expenses charged to a particular card. Keeps them in history
  // but excludes them from totals / category breakdowns.
  const archiveCardExpenses = useCallback((cardId) => {
    persist(transactions.map((t) => {
      if (t.type === 'expense' && t.paymentSource === `card-${cardId}`) {
        return { ...t, archived: true };
      }
      return t;
    }));
  }, [transactions, persist]);

  // "Archive" income for a specific month — keeps the entries in history but
  // excludes them from totals/aggregations. Also archives all income-paid
  // expenses in that month so the totals/pie reflect zero income.
  const deleteIncomeForMonth = useCallback((year, month) => {
    persist(transactions.map((t) => {
      const td = new Date(t.date);
      const inMonth = td.getMonth() === month && td.getFullYear() === year;
      if (!inMonth) return t;
      if (t.type === 'income') return { ...t, archived: true };
      // expense paid from income (or untagged legacy) for this month
      if (t.type === 'expense' && (!t.paymentSource || t.paymentSource === 'income')) {
        return { ...t, archived: true };
      }
      return t;
    }));
  }, [transactions, persist]);

  const stats = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();
    let income = 0, expense = 0;
    let weeklyExpense = 0, monthlyExpense = 0;
    let weeklyIncome = 0, monthlyIncome = 0;
    let incomeChargedExpense = 0; // expenses paid from income
    const cardChargedExpense = {}; // { [cardId]: totalCharged }
    const byCategory = {};
    const byCategoryWeekly = {};
    const byCategoryMonthly = {};
    const monthTx = [];
    transactions.forEach((t) => {
      if (t.archived) return; // skip archived entries in totals
      const d = new Date(t.date);
      const inThisMonth = d.getMonth() === m && d.getFullYear() === y;
      const amt = Number(t.amount);

      // Card-charged expenses are tracked GLOBALLY (no month boundary)
      if (t.type === 'expense' && t.paymentSource && t.paymentSource.startsWith('card-')) {
        const cardId = t.paymentSource.slice(5);
        cardChargedExpense[cardId] = (cardChargedExpense[cardId] || 0) + amt;
      }

      if (inThisMonth) {
        monthTx.push(t);
        if (t.type === 'income') {
          income += amt;
          if (t.period === 'Monthly') monthlyIncome += amt;
          else weeklyIncome += amt;
        } else {
          expense += amt;
          byCategory[t.category] = (byCategory[t.category] || 0) + amt;
          if (t.period === 'Monthly') {
            monthlyExpense += amt;
            byCategoryMonthly[t.category] = (byCategoryMonthly[t.category] || 0) + amt;
          } else {
            weeklyExpense += amt;
            byCategoryWeekly[t.category] = (byCategoryWeekly[t.category] || 0) + amt;
          }
          // Income-charged total tracked only for the current month here
          if (!t.paymentSource || !t.paymentSource.startsWith('card-')) {
            incomeChargedExpense += amt;
          }
        }
      }
    });
    return {
      income, expense, balance: income - expense, byCategory, byCategoryWeekly, byCategoryMonthly, monthTx,
      weeklyExpense, monthlyExpense, weeklyIncome, monthlyIncome,
      incomeChargedExpense, cardChargedExpense,
    };
  }, [transactions]);

  // Per-month aggregations across all history (for the month picker)
  const incomeByMonth = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => {
      if (t.type !== 'income' || t.archived) return;
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const cur = map.get(key) || { key, year: d.getFullYear(), month: d.getMonth(), total: 0 };
      cur.total += Number(t.amount);
      map.set(key, cur);
    });
    return Array.from(map.values()).sort((a, b) => new Date(b.year, b.month) - new Date(a.year, a.month));
  }, [transactions]);

  // Per-month expense (income-paid) aggregation
  const expenseByMonthIncomePaid = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => {
      if (t.type !== 'expense' || t.archived) return;
      if (t.paymentSource && t.paymentSource.startsWith('card-')) return;
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + Number(t.amount));
    });
    return map;
  }, [transactions]);

  const value = {
    transactions, loaded, addTransaction, deleteTransaction, clearAll,
    deleteAllIncome, replaceIncome, deleteIncomeForMonth, archiveCardExpenses,
    archiveAllExpenses,
    incomeByMonth, expenseByMonthIncomePaid,
    stats,
  };
  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export const useFinance = () => useContext(FinanceContext);
