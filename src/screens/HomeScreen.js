import React, { useMemo, useState, useEffect, useRef } from 'react';
import AddCardModal from '../components/AddCardModal';
import {
  View, Text, StyleSheet, ScrollView, Pressable, Animated, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Swipeable, RectButton } from 'react-native-gesture-handler';
import { useTheme } from '../theme/ThemeContext';
import { useFinance } from '../context/FinanceContext';
import { useAuth } from '../context/AuthContext';
import SwipeTabs from '../components/SwipeTabs';
import GlossyLogo from '../components/GlossyLogo';
import TransactionItem from '../components/TransactionItem';
import CardDetailModal from '../components/CardDetailModal';
import SwipeableSourceCard from '../components/SwipeableSourceCard';
import MonthPickerModal from '../components/MonthPickerModal';
import Toast from '../components/Toast';
import AppTour from '../components/AppTour';
import { useCards } from '../context/CardContext';
import EmptyState from '../components/EmptyState';

export default function HomeScreen({ navigation }) {
  const { theme } = useTheme();
  const { stats, transactions, incomeByMonth, expenseByMonthIncomePaid, deleteIncomeForMonth, archiveAllExpenses } = useFinance();
  const { user, justSignedUp, clearJustSignedUp } = useAuth();
  const { cards } = useCards();
  const [tourVisible, setTourVisible] = useState(false);

  useEffect(() => {
    if (justSignedUp) setTourVisible(true);
  }, [justSignedUp]);

  const finishTour = () => {
    setTourVisible(false);
    clearJustSignedUp();
  };
  const firstName = (user?.fullName || 'User').split(' ')[0];
  const [filter, setFilter] = useState('Weekly');
  const [cardModal, setCardModal] = useState(false);
  const [openCard, setOpenCard] = useState(null);
  const [selectedCardId, setSelectedCardId] = useState(null);
  const [sourceView, setSourceView] = useState('income'); // 'income' | 'card'
  const [toast, setToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const now = new Date();
  const currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [selectedMonthKey, setSelectedMonthKey] = useState(currentKey);
  const [monthPicker, setMonthPicker] = useState(false);

  // If the selected month has no income but there are other months with income,
  // auto-fall-back to the most recent one with income.
  React.useEffect(() => {
    if (!incomeByMonth || incomeByMonth.length === 0) return;
    const has = incomeByMonth.some((m) => m.key === selectedMonthKey);
    if (!has) setSelectedMonthKey(incomeByMonth[0].key);
  }, [incomeByMonth, selectedMonthKey]);

  // If income gets deleted entirely and a card exists, auto-switch to card view.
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

  const selectedIncomeEntry = (incomeByMonth || []).find((m) => m.key === selectedMonthKey);
  const selectedIncomeTotal = selectedIncomeEntry ? selectedIncomeEntry.total : 0;
  const selectedIncomeCharged = (expenseByMonthIncomePaid && expenseByMonthIncomePaid.get(selectedMonthKey)) || 0;
  const selectedIncomeRemaining = Math.max(0, selectedIncomeTotal - selectedIncomeCharged);
  const selectedMonthLabel = selectedIncomeEntry
    ? `${MONTH_NAMES[selectedIncomeEntry.month]} ${selectedIncomeEntry.year}`
    : `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;

  const incomeRemaining = Math.max(0, stats.income - (stats.incomeChargedExpense || 0));
  const cardRemainingFor = (c) => {
    const limit = Number(c.limit || 0);
    const charged = Number(stats.cardChargedExpense?.[c.id] || 0);
    return Math.max(0, limit - charged);
  };
  const card = cards[0];

  // Show toast when income just got exhausted
  const prevRemainingRef = useRef(incomeRemaining);
  useEffect(() => {
    if (prevRemainingRef.current > 0 && incomeRemaining === 0 && card) {
      setToastMsg('Your income balance is zero — further expenses will be charged to your card');
      setToast(true);
    }
    prevRemainingRef.current = incomeRemaining;
  }, [incomeRemaining, card]);

  const noFunds = cards.length === 0 && (!incomeByMonth || incomeByMonth.length === 0);
  const [fabAction, setFabAction] = useState('expense'); // 'expense' | 'income'
  const fabLabel =
    noFunds || fabAction === 'income' ? 'Add Income' : `Add ${filter} Expense`;

  const handleAddPress = () => {
    const wantIncome = noFunds || fabAction === 'income';
    navigation.navigate('AddTransaction', {
      period: filter,
      forceIncome: wantIncome,
      monthKey: selectedMonthKey,
    });
  };

  const fabSwipeRef = useRef(null);

  const renderFabLeftActions = () => (
    <RectButton
      onPress={() => {
        const next = fabAction === 'income' ? 'expense' : 'income';
        if (next === 'expense' && noFunds) {
          setToastMsg('Add any income or card to start adding expense');
          setToast(true);
          fabSwipeRef.current?.close();
          return;
        }
        setFabAction(next);
        fabSwipeRef.current?.close();
      }}
      style={[styles.fabSwipeAction, { backgroundColor: '#1FA86A' }]}
    >
      <Ionicons name="cash" size={18} color="#fff" />
      <Text style={styles.fabSwipeText}>{fabAction === 'income' ? 'Expense' : 'Income'}</Text>
    </RectButton>
  );

  // Transactions for the selected month (replaces current-only stats.monthTx)
  const selectedMonthTx = useMemo(() => {
    if (!selectedMonthKey) return [];
    const [yStr, mStr] = selectedMonthKey.split('-');
    const yy = Number(yStr);
    const mm = Number(mStr) - 1;
    return transactions.filter((t) => {
      const d = new Date(t.date);
      return d.getFullYear() === yy && d.getMonth() === mm;
    });
  }, [transactions, selectedMonthKey]);

  // Compute source-filtered list inline (no memo) so it always reflects the
  // latest sourceView / selectedCardId without any stale-cache risk.
  const sourceFilteredTx = (() => {
    if (sourceView === 'income') {
      return selectedMonthTx.filter((t) => {
        if (t.archived) return false;
        if (t.type === 'income') return true;
        return !t.paymentSource || t.paymentSource === 'income';
      });
    }
    if (sourceView === 'card') {
      const cid = selectedCardId || cards[0]?.id;
      if (!cid) return [];
      return transactions.filter(
        (t) => t.type === 'expense' && !t.archived && t.paymentSource === `card-${cid}`
      );
    }
    return [];
  })();

  const filtered = sourceFilteredTx.filter((t) => (t.period || 'Weekly') === filter);

  const fmtDate = (iso) => {
    const d = new Date(iso);
    return `${String(d.getDate()).padStart(2, '0')} ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]}`;
  };

  // Derive week sections inline so they always reflect the current source view
  const weekSections = (() => {
    if (filter !== 'Weekly') return [];
    const weeklyTx = sourceFilteredTx.filter((t) => (t.period || 'Weekly') === 'Weekly' && t.type === 'expense');
    const groups = new Map();
    weeklyTx.forEach((t) => {
      const from = t.from || t.date;
      const till = t.till || t.date;
      const key = `${from}|${till}`;
      if (!groups.has(key)) groups.set(key, { id: key, from, till, items: [] });
      groups.get(key).items.push(t);
    });
    return Array.from(groups.values()).map((g) => ({
      ...g,
      total: g.items.reduce((s, t) => s + Number(t.amount), 0),
      fromLabel: fmtDate(g.from),
      tillLabel: fmtDate(g.till),
    }));
  })();

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <SwipeTabs name="Home"><SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.topBar, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.brandRow}>
            <GlossyLogo size={38} icon="bar-chart" />
            <Text style={[styles.brand, { color: theme.text, marginLeft: 12 }]}>Finance</Text>
          </View>
          <View style={styles.headerRight}>
            {Platform.OS === 'web' && (
              <Pressable
                onPress={() => setCardModal(true)}
                style={[styles.addCardBtn, { borderColor: theme.accent }]}
              >
                <Ionicons name="add" size={16} color={theme.accent} />
                <Text style={[styles.addCardText, { color: theme.accent }]}>Add Card</Text>
              </Pressable>
            )}
            <View style={[styles.greetPill, { marginLeft: 8, backgroundColor: theme.accent }]}>
              <Text style={styles.greetText}>Hey, {firstName}</Text>
            </View>
          </View>
        </View>

        {((incomeByMonth && incomeByMonth.length > 0) || cards.length > 0) && (
          <View style={{ marginTop: 16 }}>
            <SwipeableSourceCard
              view={sourceView}
              onViewChange={setSourceView}
              income={selectedIncomeTotal}
              incomeRemaining={selectedIncomeRemaining}
              monthLabel={selectedMonthLabel}
              cards={cards}
              cardRemainingFor={cardRemainingFor}
              selectedCardId={selectedCardId || cards[0]?.id}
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

        <View style={styles.sectionHead}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Your expenses</Text>
          {Platform.OS !== 'web' && (
            <Pressable
              onPress={() => setCardModal(true)}
              style={[styles.addCardBtn, { borderColor: theme.accent }]}
            >
              <Ionicons name="add" size={16} color={theme.accent} />
              <Text style={[styles.addCardText, { color: theme.accent }]}>Add Card</Text>
            </Pressable>
          )}
        </View>

        <View style={[styles.segment, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {['Weekly', 'Monthly'].map((f) => {
            const active = filter === f;
            const icon = f === 'Weekly' ? 'calendar-outline' : 'calendar-number-outline';
            return (
              <Pressable key={f} onPress={() => setFilter(f)} style={{ flex: 1 }}>
                <View style={[styles.segmentBtn, active && [styles.segmentBtnActive, { backgroundColor: theme.accent, shadowColor: theme.accent }]]}>
                  {active && <View style={styles.segmentGloss} pointerEvents="none" />}
                  <Ionicons
                    name={icon}
                    size={15}
                    color={active ? '#fff' : theme.subtext}
                    style={{ marginRight: 6 }}
                  />
                  <Text style={active ? styles.segmentActive : [styles.segmentInactive, { color: theme.subtext }]}>{f}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: 16 }}>
          <View style={{ alignSelf: 'flex-start' }}>
            <Swipeable
              ref={fabSwipeRef}
              renderLeftActions={noFunds ? undefined : renderFabLeftActions}
              enabled={!noFunds}
              overshootLeft={false}
              overshootRight={false}
              friction={2}
              containerStyle={{ overflow: 'visible' }}
              childrenContainerStyle={{ overflow: 'visible' }}
            >
              <Pressable
                onPress={handleAddPress}
                style={({ pressed }) => [styles.inlineFab, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
              >
                <View style={styles.plusCircle}>
                  <View style={styles.plusGloss} />
                  <Ionicons name="add" size={18} color={theme.accent} />
                </View>
                <Text style={styles.fabText}>{fabLabel}</Text>
              </Pressable>
            </Swipeable>
          </View>
        </View>

        <View style={{ marginTop: 18 }}>
          {filter === 'Weekly' ? (
            <React.Fragment key={`weekly-${sourceView}-${selectedCardId || ''}`}>
            {weekSections.length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="No transactions yet"
                message="Tap the + button to add a weekly expense with From and Till dates."
              />
            ) : (
              weekSections.map((w) => (
                <View key={w.id} style={styles.weekSection}>
                  <View style={styles.weekHeader}>
                    <View style={styles.weekDateRow}>
                      <View style={[styles.weekPill, { backgroundColor: theme.accent }]}>
                        <Ionicons name="calendar" size={13} color="#fff" />
                        <Text style={styles.weekPillText}>From: {w.fromLabel}</Text>
                      </View>
                      <View style={[styles.weekPill, { backgroundColor: theme.accent, marginLeft: 8 }]}>
                        <Ionicons name="calendar" size={13} color="#fff" />
                        <Text style={styles.weekPillText}>Till: {w.tillLabel}</Text>
                      </View>
                    </View>
                  </View>
                  {w.items.map((t, i) => <TransactionItem key={t.id} tx={t} index={i} />)}
                  <View style={[styles.weekPill, { backgroundColor: theme.accent, alignSelf: 'flex-end', marginTop: 6 }]}>
                    <Text style={styles.weekPillText}>Total: {fmt(w.total)}</Text>
                  </View>
                </View>
              ))
            )}
            </React.Fragment>
          ) : (
            <React.Fragment key={`monthly-${sourceView}-${selectedCardId || ''}`}>
            {filtered.length === 0 ? (
              <EmptyState
                icon="receipt-outline"
                title="No transactions yet"
                message="Tap the + button to add your first income or expense."
              />
            ) : (
              filtered.map((t, i) => <TransactionItem key={t.id} tx={t} index={i} />)
            )}
            </React.Fragment>
          )}
        </View>

      </ScrollView>


      <AddCardModal visible={cardModal} onClose={() => setCardModal(false)} />
      <MonthPickerModal
        visible={monthPicker}
        options={incomeByMonth || []}
        selectedKey={selectedMonthKey}
        onSelect={(o) => setSelectedMonthKey(o.key)}
        onClose={() => setMonthPicker(false)}
      />
      <CardDetailModal
        visible={!!openCard}
        card={openCard}
        remaining={openCard ? cardRemainingFor(openCard) : 0}
        onClose={() => setOpenCard(null)}
      />
      <Toast
        visible={toast}
        message={toastMsg}
        onHide={() => setToast(false)}
        persistent
        position="top"
      />
      <AppTour visible={tourVisible} onComplete={finishTour} />
    </SafeAreaView></SwipeTabs>
  );
}

const styles = StyleSheet.create({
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
  brand: { fontSize: 16, fontWeight: '700', letterSpacing: 0.3 },
  iconRow: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: -2, right: -2, minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: '#FF3B5C', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
  },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  hello: { fontSize: 22, fontWeight: '800' },
  helloSub: { fontSize: 13, marginTop: 4 },
  headerRight: { flexDirection: 'row', alignItems: 'center' },
  addCardBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1.5,
  },
  addCardText: { fontSize: 13, fontWeight: '800', marginLeft: 4 },
  greetPill: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
    backgroundColor: '#3BA8D4',
  },
  greetText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  sectionHead: {
    marginTop: 26, marginBottom: 12,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  sectionTitle: { fontSize: 17, fontWeight: '800' },
  segment: { flexDirection: 'row', borderRadius: 999, padding: 5, borderWidth: 1 },
  segmentBtn: {
    paddingVertical: 12, borderRadius: 999,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#3BA8D4',
    borderRadius: 999,
    shadowOpacity: 0.55, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  segmentGloss: {
    position: 'absolute', top: 1, left: 8, right: 8, height: '50%',
    borderTopLeftRadius: 999, borderTopRightRadius: 999,
    borderBottomLeftRadius: 999, borderBottomRightRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.32)',
  },
  segmentActive: { color: '#FFFFFF', fontWeight: '800' },
  segmentInactive: { fontWeight: '600' },
  inlineFab: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999,
    shadowOpacity: 0.5, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  fabSwipeAction: {
    width: 90, justifyContent: 'center', alignItems: 'center',
    borderRadius: 999, marginRight: 8,
  },
  fabSwipeText: { color: '#fff', fontSize: 11, fontWeight: '800', marginTop: 3 },
  plusCircle: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)',
  },
  plusGloss: {
    position: 'absolute', top: 2, left: 4, right: 4, height: 12,
    borderTopLeftRadius: 14, borderTopRightRadius: 14,
    borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.85)',
    opacity: 0.6,
  },
  fabText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14, marginLeft: 10 },
  swipeHint: { fontSize: 11, textAlign: 'center', marginTop: 8, fontWeight: '600' },
  totalsRow: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 20 },
  totalPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#3BA8D4', borderRadius: 999,
    paddingHorizontal: 16, paddingVertical: 10,
    shadowColor: '#3BA8D4', shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  totalLabel: { color: '#fff', fontSize: 11, fontWeight: '700', letterSpacing: 0.4, opacity: 0.9, marginRight: 8 },
  totalValue: { color: '#fff', fontSize: 14, fontWeight: '800' },
  addWeekBtn: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999,
    borderWidth: 1.5, alignSelf: 'flex-start', marginBottom: 16,
  },
  addWeekText: { fontSize: 13, fontWeight: '800', marginLeft: 6 },
  weekSection: { marginBottom: 22 },
  weekHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: 10, flexWrap: 'wrap',
  },
  weekDateRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', flex: 1, rowGap: 6 },
  weekPill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
  },
  weekPillText: { color: '#fff', fontWeight: '800', fontSize: 12, marginLeft: 6 },
  weekDel: { padding: 6 },
  weekEmpty: { fontSize: 12, fontStyle: 'italic', marginVertical: 8 },
  weekTotalPill: {
    alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, marginTop: 6,
  },
  weekTotalLabel: { color: '#fff', fontSize: 11, fontWeight: '700', marginRight: 6 },
  weekTotalValue: { color: '#fff', fontSize: 13, fontWeight: '800' },
});
