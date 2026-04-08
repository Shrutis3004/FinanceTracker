import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Animated } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import { useCards } from '../context/CardContext';
import CardDetailModal from '../components/CardDetailModal';
import SwipeableSourceCard from '../components/SwipeableSourceCard';
import { getCategory } from '../constants/categories';
import EmptyState from '../components/EmptyState';
import PieChart from '../components/PieChart';
import BarChart from '../components/BarChart';
import SwipeTabs from '../components/SwipeTabs';
import GlossyLogo from '../components/GlossyLogo';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function BalancesScreen() {
  const { theme } = useTheme();
  const { stats, transactions, incomeByMonth, expenseByMonthIncomePaid, deleteIncomeForMonth, archiveAllExpenses } = useFinance();
  const { user } = useAuth();
  const { cards } = useCards();
  const firstName = (user?.fullName || 'User').split(' ')[0];
  const now = new Date();
  const cardRemainingFor = (c) => {
    const limit = Number(c.limit || 0);
    const charged = Number(stats.cardChargedExpense?.[c.id] || 0);
    return Math.max(0, limit - charged);
  };
  const [openCard, setOpenCard] = useState(null);

  // Per-month income (selectable via the swipeable card)
  const MNAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const cur = new Date();
  const curKey = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonthKey, setSelectedMonthKey] = useState(curKey);
  const [selectedCardId, setSelectedCardId] = useState(cards[0]?.id);
  const [sourceView, setSourceView] = useState('income'); // 'income' | 'card'

  const selectedIncomeEntry = (incomeByMonth || []).find((m) => m.key === selectedMonthKey);
  const selectedIncomeTotal = selectedIncomeEntry ? selectedIncomeEntry.total : 0;
  const selectedIncomeCharged = (expenseByMonthIncomePaid && expenseByMonthIncomePaid.get(selectedMonthKey)) || 0;
  const incomeRemaining = Math.max(0, selectedIncomeTotal - selectedIncomeCharged);
  const selectedMonthLabel = selectedIncomeEntry
    ? `${MNAMES[selectedIncomeEntry.month]} ${selectedIncomeEntry.year}`
    : `${MNAMES[cur.getMonth()]} ${cur.getFullYear()}`;

  // If selected month has no income but other months do, fall back to most recent.
  React.useEffect(() => {
    if (!incomeByMonth || incomeByMonth.length === 0) return;
    const has = incomeByMonth.some((m) => m.key === selectedMonthKey);
    if (!has) setSelectedMonthKey(incomeByMonth[0].key);
  }, [incomeByMonth, selectedMonthKey]);

  // If income gets deleted entirely and a card exists, switch to card view.
  // If neither exists, fall back to income (the section will hide entirely)
  // and archive any remaining expenses so totals/pie reset to zero.
  React.useEffect(() => {
    const noIncome = !incomeByMonth || incomeByMonth.length === 0;
    const noCards = cards.length === 0;
    if (noIncome && cards.length > 0 && sourceView === 'income') {
      setSourceView('card');
    } else if (!noIncome && sourceView === 'card' && cards.length === 0) {
      setSourceView('income');
    }
    if (noIncome && noCards) {
      const hasUnarchived = transactions.some((t) => t.type === 'expense' && !t.archived);
      if (hasUnarchived) archiveAllExpenses();
    }
  }, [incomeByMonth, cards, sourceView, transactions]);

  // Selected card values
  const selectedCard = cards.find((c) => c.id === selectedCardId) || cards[0];
  const selectedCardLimit = selectedCard ? Number(selectedCard.limit || 0) : 0;
  const selectedCardCharged = selectedCard ? Number(stats.cardChargedExpense?.[selectedCard.id] || 0) : 0;
  const selectedCardRemaining = Math.max(0, selectedCardLimit - selectedCardCharged);

  const summaryCards = sourceView === 'card' && selectedCard
    ? [
        { label: 'Card Limit', value: selectedCardLimit, icon: 'card' },
        { label: 'Expense', value: selectedCardCharged, icon: 'trending-down' },
        { label: 'Balance Available', value: selectedCardRemaining, icon: 'wallet' },
      ]
    : [
        { label: 'Income', value: selectedIncomeTotal, icon: 'cash' },
        { label: 'Expense', value: selectedIncomeCharged, icon: 'trending-down' },
        { label: 'Balance', value: incomeRemaining, icon: 'wallet' },
      ];

  const [chartView, setChartView] = useState('Monthly');

  const buildBreakdown = (src) => {
    const entries = Object.entries(src).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
    return entries.map(([id, val]) => ({
      id, val, pct: val / total, meta: getCategory('expense', id),
    }));
  };

  const weeklyBreakdown = useMemo(() => buildBreakdown(stats.byCategoryWeekly || {}), [stats.byCategoryWeekly]);
  // Monthly view shows ALL expenses (weekly + monthly tagged) for the current month
  const monthlyBreakdown = useMemo(() => buildBreakdown(stats.byCategory || {}), [stats.byCategory]);
  const catBreakdown = chartView === 'Monthly' ? monthlyBreakdown : weeklyBreakdown;
  const periodTotal = chartView === 'Monthly' ? stats.expense : stats.weeklyExpense;

  // Group weekly expenses by their from/till week range, and within each compute per-category totals
  const weeksData = useMemo(() => {
    const weeklyTx = stats.monthTx.filter((t) => (t.period || 'Weekly') === 'Weekly' && t.type === 'expense');
    const map = new Map();
    weeklyTx.forEach((t) => {
      const from = t.from || t.date;
      const till = t.till || t.date;
      const key = `${from}|${till}`;
      if (!map.has(key)) map.set(key, { key, from, till, total: 0, byCat: {} });
      const w = map.get(key);
      w.total += Number(t.amount);
      w.byCat[t.category] = (w.byCat[t.category] || 0) + Number(t.amount);
    });
    return Array.from(map.values()).sort((a, b) => new Date(a.from) - new Date(b.from));
  }, [stats.monthTx]);

  const fmtDate = (iso) => {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]}`;
  };

  const PALETTE = ['#3BA8D4', '#7C4DFF', '#FF6B35', '#26A69A', '#E91E63', '#FFCA28', '#5C6BC0', '#66BB6A'];

  // Build per-week pie data (each week is a slice) with distinct colors
  const weekSlices = useMemo(() => {
    const weeklyTx = stats.monthTx.filter((t) => (t.period || 'Weekly') === 'Weekly' && t.type === 'expense' && !t.archived);
    const groups = new Map();
    weeklyTx.forEach((t) => {
      const key = `${t.from || t.date}|${t.till || t.date}`;
      if (!groups.has(key)) groups.set(key, { key, total: 0, from: t.from || t.date, till: t.till || t.date });
      groups.get(key).total += Number(t.amount);
    });
    const arr = Array.from(groups.values()).sort((a, b) => new Date(a.from) - new Date(b.from));
    return arr.map((g, i) => ({ value: g.total, color: PALETTE[i % PALETTE.length], from: g.from, till: g.till }));
  }, [stats.monthTx]);

  const [pieMode, setPieMode] = useState('Weekly'); // or 'Monthly'

  // All months history (every month with any expense), for the Monthly inner pie
  const monthsHistory = useMemo(() => {
    const map = new Map();
    transactions.forEach((t) => {
      if (t.type !== 'expense' || t.archived) return;
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          year: d.getFullYear(),
          month: d.getMonth(),
          label: `${MONTH_NAMES[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
          total: 0,
        });
      }
      map.get(key).total += Number(t.amount);
    });
    return Array.from(map.values()).sort((a, b) => new Date(a.year, a.month) - new Date(b.year, b.month));
  }, [transactions]);

  const monthSlices = useMemo(() => {
    return monthsHistory.map((m, i) => {
      const start = new Date(m.year, m.month, 1);
      const end = new Date(m.year, m.month + 1, 0);
      return {
        value: m.total,
        color: PALETTE[i % PALETTE.length],
        label: m.label,
        from: start.toISOString(),
        till: end.toISOString(),
      };
    });
  }, [monthsHistory]);

  // Crossfade animation when switching chart view
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }).start();
  }, [chartView]);

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Bump a key on every tab focus to retrigger pie animation
  const [chartKey, setChartKey] = useState(0);
  useFocusEffect(useCallback(() => { setChartKey((k) => k + 1); }, []));

  return (
    <SwipeTabs name="Balances"><SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.topBar, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.brandRow}>
            <GlossyLogo size={38} icon="bar-chart" />
            <Text style={[styles.brand, { color: theme.text, marginLeft: 12 }]}>Finance</Text>
          </View>
          <View style={[styles.greetPill, { backgroundColor: theme.accent }]}>
            <Text style={styles.greetText}>Hey, {firstName}</Text>
          </View>
        </View>

        <Text style={[styles.h1, { color: theme.text, marginTop: 22 }]}>Your Balances</Text>
        <Text style={[styles.sub, { color: theme.subtext }]}>
          Manage your monthly spending · {MONTH_NAMES[now.getMonth()]} {now.getFullYear()}
        </Text>


        {((incomeByMonth && incomeByMonth.length > 0) || cards.length > 0) && (
          <View style={{ marginTop: 16 }}>
            <SwipeableSourceCard
              view={sourceView}
              onViewChange={setSourceView}
              income={selectedIncomeTotal}
              incomeRemaining={incomeRemaining}
              monthLabel={selectedMonthLabel}
              cards={cards}
              cardRemainingFor={cardRemainingFor}
              selectedCardId={selectedCardId}
              onSelectCard={setSelectedCardId}
              monthOptions={incomeByMonth || []}
              selectedMonthKey={selectedMonthKey}
              onSelectMonth={(o) => setSelectedMonthKey(o.key)}
              onDeleteIncome={() => {
                if (selectedIncomeEntry) {
                  deleteIncomeForMonth(selectedIncomeEntry.year, selectedIncomeEntry.month);
                }
              }}
            />
            <Text style={[styles.swipeHint, { color: theme.subtext }]}>← swipe to switch between income and card →</Text>
          </View>
        )}

        <View style={{ marginTop: 20, gap: 12 }}>
          {summaryCards.map((c) => (
            <View
              key={c.label}
              style={[styles.statCard, { backgroundColor: theme.card, borderColor: theme.border }]}
            >
              <View style={[styles.statStrip, { backgroundColor: theme.accent }]} />
              <GlossyLogo size={42} icon={c.icon} />
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[styles.statLabel, { color: theme.subtext }]}>{c.label}</Text>
                <Text style={[styles.statValue, { color: theme.text }]}>{fmt(c.value)}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeadRow}>
          <Text style={[styles.section, { color: theme.text }]}>Spending by category</Text>
          <View style={[styles.chartToggle, { backgroundColor: theme.card, borderColor: theme.border }]}>
            {['Weekly', 'Monthly'].map((p) => {
              const active = chartView === p;
              return (
                <Pressable key={p} onPress={() => setChartView(p)}>
                  <View style={[styles.chartToggleBtn, active && [styles.chartToggleActive, { backgroundColor: theme.accent }]]}>
                    <Text style={[styles.chartToggleText, { color: active ? '#fff' : theme.subtext }]}>{p}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Animated.View style={[styles.chartCard, { opacity: fade, backgroundColor: theme.card, borderColor: theme.accent }]}>
          {chartView === 'Monthly' ? (
            <>
              <View style={[styles.modeToggle, { backgroundColor: theme.bg, borderColor: theme.border }]}>
                {['Weekly', 'Monthly'].map((m) => {
                  const active = pieMode === m;
                  return (
                    <Pressable key={m} onPress={() => setPieMode(m)}>
                      <View style={[styles.modeBtn, active && { backgroundColor: theme.accent, borderRadius: 999 }]}>
                        <Text style={[styles.modeText, { color: active ? '#fff' : theme.subtext }]}>{m}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              {pieMode === 'Weekly' ? (
                <PieChart
                  key={`pie-${chartKey}-weekly`}
                  data={
                    weekSlices.length
                      ? weekSlices.map((w, i) => ({
                          value: w.value,
                          color: w.color,
                          label: weeksData[i] ? fmtDate(weeksData[i].from) : `Week ${i + 1}`,
                        }))
                      : [{ value: 1, color: theme.accent }]
                  }
                  total={weekSlices.reduce((s, w) => s + w.value, 0)}
                  label="Weeks"
                  loop={weekSlices.length === 0}
                  interactive
                />
              ) : (
                <PieChart
                  key={`pie-${chartKey}-monthly`}
                  data={monthSlices.length ? monthSlices : [{ value: 1, color: theme.accent }]}
                  total={monthSlices.reduce((s, m) => s + m.value, 0)}
                  label="Months"
                  loop={monthSlices.length === 0}
                  interactive
                />
              )}
            </>
          ) : (
            weeklyBreakdown.length ? (
              <BarChart
                key={`bar-${chartKey}`}
                data={weeklyBreakdown.map((c) => ({
                  value: c.val,
                  color: c.meta.color,
                  label: c.meta.label,
                }))}
                yLabels={weeksData.map((w) => fmtDate(w.from))}
                xTitle="Category"
                yTitle="Week"
                width={340}
                height={280}
              />
            ) : (
              <PieChart
                key={`pie-empty-${chartKey}`}
                data={[{ value: 1, color: theme.accent }]}
                total={0}
                label="Spent"
                loop={true}
              />
            )
          )}
        </Animated.View>

        {chartView === 'Monthly' && pieMode === 'Weekly' && weekSlices.length > 0 && (
          <View style={[styles.weekPill, { backgroundColor: theme.card, borderColor: theme.accent }]}>
            <View style={styles.weekPillHead}>
              <View style={[styles.weekDateChip, { backgroundColor: theme.accent }]}>
                <Text style={styles.weekDateText}>By Week</Text>
              </View>
              <Text style={[styles.weekTotalText, { color: theme.text }]}>
                {fmt(weekSlices.reduce((s, w) => s + w.value, 0))}
              </Text>
            </View>
            <View style={{ gap: 8, marginTop: 10 }}>
              {weekSlices.map((w, i) => {
                const total = weekSlices.reduce((s, x) => s + x.value, 0) || 1;
                const pct = w.value / total;
                return (
                  <View key={i}>
                    <View style={styles.catRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View style={[styles.catDot, { backgroundColor: w.color }]} />
                        <Text style={[styles.catLabel, { color: theme.text }]}>From: {fmtDate(w.from)} - Till:{fmtDate(w.till)}</Text>
                      </View>
                      <Text style={[styles.catVal, { color: theme.subtext }]}>
                        {fmt(w.value)} - {(pct * 100).toFixed(0)}%
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: theme.card2 }]}>
                      <LinearGradient
                        colors={[w.color, w.color + 'AA']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.barFill, { width: `${Math.max(pct * 100, 4)}%` }]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {chartView === 'Monthly' && pieMode === 'Monthly' && monthSlices.length > 0 && (
          <View style={[styles.weekPill, { backgroundColor: theme.card, borderColor: theme.accent }]}>
            <View style={styles.weekPillHead}>
              <View style={[styles.weekDateChip, { backgroundColor: theme.accent }]}>
                <Text style={styles.weekDateText}>By Month</Text>
              </View>
              <Text style={[styles.weekTotalText, { color: theme.text }]}>
                {fmt(monthSlices.reduce((s, m) => s + m.value, 0))}
              </Text>
            </View>
            <View style={{ gap: 8, marginTop: 10 }}>
              {monthSlices.map((m, i) => {
                const total = monthSlices.reduce((s, x) => s + x.value, 0) || 1;
                const pct = m.value / total;
                return (
                  <View key={i}>
                    <View style={styles.catRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                        <View style={[styles.catDot, { backgroundColor: m.color }]} />
                        <Text style={[styles.catLabel, { color: theme.text }]}>From: {fmtDate(m.from)} - Till:{fmtDate(m.till)}</Text>
                      </View>
                      <Text style={[styles.catVal, { color: theme.subtext }]}>
                        {fmt(m.value)} - {(pct * 100).toFixed(0)}%
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: theme.card2 }]}>
                      <LinearGradient
                        colors={[m.color, m.color + 'AA']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.barFill, { width: `${Math.max(pct * 100, 4)}%` }]}
                      />
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {chartView === 'Weekly' && (
          weeksData.length > 0 && (
            <View style={{ gap: 14 }}>
              {weeksData.map((w) => {
                const cats = Object.entries(w.byCat).map(([id, val]) => ({
                  id, val, meta: getCategory('expense', id), pct: val / (w.total || 1),
                }));
                return (
                  <View key={w.key} style={[styles.weekPill, { backgroundColor: theme.card, borderColor: theme.accent }]}>
                    <View style={styles.weekPillHead}>
                      <View style={[styles.weekDateChip, { backgroundColor: theme.accent }]}>
                        <Text style={styles.weekDateText}>From: {fmtDate(w.from)} - Till:{fmtDate(w.till)}</Text>
                      </View>
                      <Text style={[styles.weekTotalText, { color: theme.text }]}>{fmt(w.total)}</Text>
                    </View>
                    <View style={{ gap: 8, marginTop: 10 }}>
                      {cats.map((c) => (
                        <View key={c.id}>
                          <View style={styles.catRow}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                              <View style={[styles.catDot, { backgroundColor: c.meta.color }]} />
                              <Text style={[styles.catLabel, { color: theme.text }]}>{c.meta.label}</Text>
                            </View>
                            <Text style={[styles.catVal, { color: theme.subtext }]}>
                              {fmt(c.val)} - {(c.pct * 100).toFixed(0)}%
                            </Text>
                          </View>
                          <View style={[styles.barTrack, { backgroundColor: theme.card2 }]}>
                            <LinearGradient
                              colors={[c.meta.color, c.meta.color + 'AA']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={[styles.barFill, { width: `${Math.max(c.pct * 100, 4)}%` }]}
                            />
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          )
        )}
      </ScrollView>
      <CardDetailModal
        visible={!!openCard}
        card={openCard}
        remaining={openCard ? cardRemainingFor(openCard) : 0}
        onClose={() => setOpenCard(null)}
      />
    </SafeAreaView></SwipeTabs>
  );
}

const styles = StyleSheet.create({
  h1: { fontSize: 26, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 4 },
  statCard: {
    flexDirection: 'row', alignItems: 'center',
    padding: 16, paddingLeft: 22, borderRadius: 16, borderWidth: 1,
    overflow: 'hidden',
  },
  statStrip: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 6,
  },
  statLabel: { fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  statValue: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  section: { fontSize: 17, fontWeight: '800', marginTop: 28, marginBottom: 14 },
  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  catDot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  catLabel: { fontSize: 14, fontWeight: '600' },
  catVal: { fontSize: 12, fontWeight: '600' },
  barTrack: { height: 10, borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 6 },
  chartCard: {
    padding: 18, marginBottom: 18, alignItems: 'center',
    borderRadius: 32, borderWidth: 1.5,
  },
  modeToggle: {
    flexDirection: 'row', borderRadius: 999, padding: 4, borderWidth: 1, marginBottom: 12,
  },
  modeBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999 },
  modeText: { fontSize: 11, fontWeight: '800' },
  weekPill: {
    borderRadius: 24, borderWidth: 1.5, padding: 16, marginBottom: 12,
  },
  weekPillHead: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  weekDateChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  weekDateText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  weekTotalText: { fontSize: 16, fontWeight: '800' },
  swipeHint: { fontSize: 11, textAlign: 'center', marginTop: 8, fontWeight: '600' },
  chartHint: { fontSize: 12, marginTop: 12 },
  sectionHeadRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 28, marginBottom: 14,
  },
  chartToggle: { flexDirection: 'row', borderRadius: 999, padding: 4, borderWidth: 1 },
  chartToggleBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  chartToggleActive: { borderRadius: 999 },
  chartToggleText: { fontSize: 11, fontWeight: '800' },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderWidth: 1,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  logo: {
    width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', marginRight: 12,
  },
  logoText: { fontSize: 18, fontWeight: '900', color: '#0E0E14' },
  brand: { fontSize: 16, fontWeight: '700' },
  iconRow: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: '#FF3B5C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  greetPill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: '#3BA8D4',
  },
  greetText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
});
