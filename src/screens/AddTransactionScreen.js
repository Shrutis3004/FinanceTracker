import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, ScrollView,
  KeyboardAvoidingView, Platform, Alert, TouchableWithoutFeedback, Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useFinance } from '../context/FinanceContext';
import { useCards } from '../context/CardContext';
import { CATEGORIES } from '../constants/categories';
import Toast from '../components/Toast';
import CalendarPickerModal from '../components/CalendarPickerModal';

export default function AddTransactionScreen({ navigation, route }) {
  const { theme } = useTheme();
  const { addTransaction, replaceIncome, stats, incomeByMonth, expenseByMonthIncomePaid } = useFinance();
  const { cards } = useCards();
  const [toast, setToast] = useState(false);
  const [limitToast, setLimitToast] = useState(false);
  const [limitMsg, setLimitMsg] = useState('');

  const initialPeriod = route?.params?.period === 'Monthly' ? 'Monthly' : 'Weekly';
  const forceIncome = !!route?.params?.forceIncome;
  const monthKey = route?.params?.monthKey;
  const [type, setType] = useState(forceIncome ? 'income' : 'expense');
  const [period, setPeriod] = useState(initialPeriod);
  const [customCat, setCustomCat] = useState('');
  const [otherOpen, setOtherOpen] = useState(false);
  const [paymentSource, setPaymentSource] = useState('income'); // 'income' | `card-${id}`
  const [showCardPicker, setShowCardPicker] = useState(false);
  const [calendarTarget, setCalendarTarget] = useState(null); // 'from' | 'till' | 'date'

  // Default payment source: income if any, else first card
  React.useEffect(() => {
    if ((Number(stats.income) || 0) === 0 && cards.length > 0 && paymentSource === 'income') {
      setPaymentSource(`card-${cards[0].id}`);
    }
  }, [stats.income, cards.length]);
  const fromRef = React.useRef(null);
  const tillRef = React.useRef(null);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES.expense[0].id);
  const [note, setNote] = useState('');
  const [date] = useState(new Date().toISOString());
  const todayYMD = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  // Default date based on the month picked on Home (so Add Income/Expense
  // for June lands in June by default).
  const defaultYMDForMonth = (key) => {
    if (!key || !/^\d{4}-\d{2}$/.test(key)) return todayYMD();
    const today = new Date();
    const [yy, mm] = key.split('-').map(Number);
    if (today.getFullYear() === yy && (today.getMonth() + 1) === mm) return todayYMD();
    return `${yy}-${String(mm).padStart(2, '0')}-01`;
  };
  const initialDate = defaultYMDForMonth(monthKey);
  const [from, setFrom] = useState(initialDate);
  const [till, setTill] = useState('');
  const [dateInput, setDateInput] = useState(initialDate);
  const dateRef = React.useRef(null);
  const [errors, setErrors] = useState({});

  // Income amount for the default/picked month (used to prefill on the Income tab)
  const monthIncomeAmount = (() => {
    if (!monthKey) return Number(stats.income) || 0;
    const e = (incomeByMonth || []).find((m) => m.key === monthKey);
    return e ? Number(e.total) : 0;
  })();

  const switchType = (t) => {
    if (t === 'expense' && forceIncome) return; // disabled
    setType(t);
    setCategory(CATEGORIES[t][0].id);
    if (t === 'income') {
      if (monthIncomeAmount > 0) setAmount(String(monthIncomeAmount));
      else setAmount('');
    } else if (t === 'expense') {
      setAmount('');
    }
  };

  const isOther = category === 'other_exp' || category === 'other_inc';

  // On mount: if user opened with intent to add income, prefill with the
  // selected month's income (or current month's if none).
  React.useEffect(() => {
    if (type === 'income' && monthIncomeAmount > 0 && !amount) {
      setAmount(String(monthIncomeAmount));
    }
  }, []);

  // Show toast when on expense tab without any card or income
  React.useEffect(() => {
    if (type === 'expense' && stats.income === 0 && cards.length === 0) {
      setToast(true);
    } else {
      setToast(false);
    }
  }, [type, stats.income, cards.length]);

  const validate = () => {
    const e = {};
    const num = parseFloat(amount);
    if (!amount || isNaN(num) || num <= 0) e.amount = 'Enter a valid amount';
    if (!category) e.category = 'Pick a category';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = () => {
    if (!validate()) return;
    const isYMD = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));
    if (type === 'income') {
      let incomeDate = new Date().toISOString();
      if (isYMD(dateInput)) incomeDate = new Date(dateInput).toISOString();
      replaceIncome(parseFloat(amount), incomeDate);
      navigation.goBack();
      return;
    }

    // Budget validation for expenses
    const amt = parseFloat(amount);

    // Determine the month of THIS expense (from the From date for weekly,
    // dateInput for monthly).
    const expenseDate = (period === 'Weekly' && isYMD(from))
      ? new Date(from)
      : (isYMD(dateInput) ? new Date(dateInput) : new Date());
    const expMonthKey = `${expenseDate.getFullYear()}-${String(expenseDate.getMonth() + 1).padStart(2, '0')}`;

    // Income total for THAT month
    const incomeForMonth = ((incomeByMonth || []).find((m) => m.key === expMonthKey)?.total) || 0;
    const incomeChargedForMonth = (expenseByMonthIncomePaid && expenseByMonthIncomePaid.get(expMonthKey)) || 0;
    const incomeRemaining = Math.max(0, incomeForMonth - incomeChargedForMonth);

    const cardCharges = stats.cardChargedExpense || {};
    const totalCardRemaining = cards.reduce(
      (s, c) => s + Math.max(0, Number(c.limit || 0) - Number(cardCharges[c.id] || 0)),
      0
    );
    const hasIncome = incomeForMonth > 0;
    const hasCard = cards.length > 0;
    const totalAvailable = incomeRemaining + totalCardRemaining;

    // Validate against the chosen payment source
    let sourceRemaining = 0;
    let sourceLabel = '';
    if (paymentSource === 'income') {
      sourceRemaining = incomeRemaining;
      sourceLabel = `income for ${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][expenseDate.getMonth()]}`;
    } else if (paymentSource.startsWith('card-')) {
      const id = paymentSource.slice(5);
      const c = cards.find((x) => x.id === id);
      if (c) {
        sourceRemaining = Math.max(0, Number(c.limit || 0) - Number(cardCharges[id] || 0));
        sourceLabel = `card ending ${(c.number || '').slice(-4)}`;
      }
    }

    const monthName = ['January','February','March','April','May','June','July','August','September','October','November','December'][expenseDate.getMonth()];

    if (!hasIncome && !hasCard) {
      setLimitMsg(`You can't add this expense for ${monthName} — no income has been added for this month.`);
      setLimitToast(true);
      return;
    }

    if (paymentSource === 'income' && !hasIncome && hasCard) {
      setLimitMsg(`Income not added for ${monthName} — please switch "Pay From" to Card.`);
      setLimitToast(true);
      return;
    }

    if (amt > sourceRemaining) {
      setLimitMsg(`You can't add this expense — your selected ${sourceLabel} only has ₹${sourceRemaining.toLocaleString('en-IN')} left.`);
      setLimitToast(true);
      return;
    }
    let txDate = date;
    if (period === 'Monthly' || type === 'income') {
      if (!isYMD(dateInput)) {
        setErrors({ ...errors, dateInput: 'Date must be YYYY-MM-DD' });
        return;
      }
      txDate = new Date(dateInput).toISOString();
    }
    let payload = {
      type, period, amount: parseFloat(amount), category,
      note: note.trim(), date: txDate,
      customLabel: isOther ? customCat.trim() : undefined,
      paymentSource,
    };
    if (period === 'Weekly' && type === 'expense') {
      if (!isYMD(from)) {
        setErrors({ ...errors, from: 'From date must be YYYY-MM-DD' });
        return;
      }
      if (till && !isYMD(till)) {
        setErrors({ ...errors, till: 'Till date must be YYYY-MM-DD' });
        return;
      }
      const fromIso = new Date(from).toISOString();
      const tillD = till ? new Date(till) : new Date(from);
      if (!till) tillD.setDate(tillD.getDate() + 6);
      const tillIso = tillD.toISOString();
      payload = { ...payload, from: fromIso, till: tillIso, date: fromIso };
    }
    addTransaction(payload);
    navigation.goBack();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }} edges={['top']}>
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        style={{ flex: 1 }}
      >
          <View style={{ flex: 1 }}>
            <View style={styles.header}>
              <Pressable onPress={() => navigation.goBack()} style={[styles.iconBtn, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <Ionicons name="close" size={22} color={theme.text} />
              </Pressable>
              <Text style={[styles.title, { color: theme.text }]}>Add Transaction</Text>
              <View style={{ width: 42 }} />
            </View>

            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              showsVerticalScrollIndicator={false}
            >
              <View style={[styles.typeSwitch, { backgroundColor: theme.card, borderColor: theme.border }]}>
                {['expense', 'income'].map((t) => {
                  const active = type === t;
                  const icon = t === 'income' ? 'arrow-down' : 'arrow-up';
                  const disabled = forceIncome && t === 'expense';
                  return (
                    <Pressable key={t} onPress={() => switchType(t)} style={{ flex: 1 }} disabled={disabled}>
                      <View style={[
                        styles.typeBtn,
                        active && [styles.typeBtnActive, { backgroundColor: theme.accent, shadowColor: theme.accent }],
                        disabled && { opacity: 0.4 },
                      ]}>
                        {active && <View style={styles.typeGloss} pointerEvents="none" />}
                        <Ionicons name={icon} size={15} color={active ? '#fff' : theme.subtext} style={{ marginRight: 6 }} />
                        <Text style={active ? styles.typeActive : [styles.typeInactive, { color: theme.subtext }]}>{t.toUpperCase()}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {type === 'expense' && (cards.length > 0 || stats.income > 0) ? (
                <>
                  <View style={styles.amountPayRow}>
                    <View style={{ flex: 1.2 }}>
                      <Text style={[styles.label, { color: theme.subtext, marginTop: 0 }]}>AMOUNT</Text>
                      <View style={[styles.amountWrap, { backgroundColor: theme.card }]}>
                        <Text style={[styles.currency, { color: theme.subtext }]}>₹</Text>
                        <TextInput
                          value={amount}
                          onChangeText={(v) => { setAmount(v.replace(/[^0-9.]/g, '')); if (errors.amount) setErrors({ ...errors, amount: undefined }); }}
                          placeholder="0.00"
                          placeholderTextColor={theme.subtext}
                          keyboardType="decimal-pad"
                          style={[styles.amountInput, { color: theme.text, outlineStyle: 'none' }]}
                        />
                      </View>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={[styles.label, { color: theme.subtext, marginTop: 0 }]}>PAY FROM</Text>
                      <View style={[styles.paySwitch, { backgroundColor: theme.card, borderColor: theme.border }]}>
                        {stats.income > 0 && (
                          <Pressable onPress={() => { setPaymentSource('income'); setShowCardPicker(false); }} style={{ flex: 1 }}>
                            <View style={[styles.payBtn, paymentSource === 'income' && { backgroundColor: theme.accent, borderRadius: 999 }]}>
                              <Ionicons name="cash" size={12} color={paymentSource === 'income' ? '#fff' : theme.subtext} />
                              <Text style={[styles.payText, { color: paymentSource === 'income' ? '#fff' : theme.subtext }]}>Income</Text>
                            </View>
                          </Pressable>
                        )}
                        {cards.length > 0 && (
                          <Pressable onPress={() => {
                            if (cards.length === 1) {
                              setPaymentSource(`card-${cards[0].id}`);
                              setShowCardPicker(false);
                            } else {
                              setPaymentSource(`card-${cards[0].id}`);
                              setShowCardPicker(true);
                            }
                          }} style={{ flex: 1 }}>
                            <View style={[styles.payBtn, paymentSource.startsWith('card-') && { backgroundColor: theme.accent, borderRadius: 999 }]}>
                              <Ionicons name="card" size={12} color={paymentSource.startsWith('card-') ? '#fff' : theme.subtext} />
                              <Text style={[styles.payText, { color: paymentSource.startsWith('card-') ? '#fff' : theme.subtext }]}>Card</Text>
                            </View>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  </View>
                  {errors.amount && <Text style={[styles.err, { color: theme.expense }]}>{errors.amount}</Text>}

                  {showCardPicker && cards.length > 1 && (
                    <View style={{ marginTop: 12, gap: 6 }}>
                      {cards.map((c) => {
                        const cardCharges = stats.cardChargedExpense || {};
                        const remaining = Math.max(0, Number(c.limit || 0) - Number(cardCharges[c.id] || 0));
                        const selected = paymentSource === `card-${c.id}`;
                        return (
                          <Pressable key={c.id} onPress={() => { setPaymentSource(`card-${c.id}`); setShowCardPicker(false); }}>
                            <View style={[styles.cardPick, { backgroundColor: theme.card, borderColor: selected ? theme.accent : theme.border }]}>
                              <Ionicons name="card" size={16} color={theme.accent} />
                              <Text style={[styles.cardPickText, { color: theme.text }]}>•••• {(c.number || '').slice(-4)}</Text>
                              <Text style={[styles.cardPickBal, { color: theme.subtext }]}>₹{remaining.toLocaleString('en-IN')}</Text>
                            </View>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </>
              ) : (
                <>
                  <Text style={[styles.label, { color: theme.subtext }]}>AMOUNT</Text>
                  <View style={[styles.amountWrap, { backgroundColor: theme.card }]}>
                    <Text style={[styles.currency, { color: theme.subtext }]}>₹</Text>
                    <TextInput
                      value={amount}
                      onChangeText={(v) => { setAmount(v.replace(/[^0-9.]/g, '')); if (errors.amount) setErrors({ ...errors, amount: undefined }); }}
                      placeholder="0.00"
                      placeholderTextColor={theme.subtext}
                      keyboardType="decimal-pad"
                      style={[styles.amountInput, { color: theme.text, outlineStyle: 'none' }]}
                    />
                  </View>
                  {errors.amount && <Text style={[styles.err, { color: theme.expense }]}>{errors.amount}</Text>}
                </>
              )}

              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: theme.subtext, marginTop: 0 }]}>CATEGORY</Text>
                {type === 'expense' && (
                  <View style={[styles.periodToggle, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    {['Weekly', 'Monthly'].map((p) => {
                      const active = period === p;
                      return (
                        <Pressable key={p} onPress={() => setPeriod(p)}>
                          <View style={[styles.periodBtn, active && { backgroundColor: theme.accent, borderRadius: 999 }]}>
                            <Text style={[styles.periodText, { color: active ? '#fff' : theme.subtext }]}>{p}</Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
              <View style={styles.catGrid}>
                {CATEGORIES[type].map((c) => {
                  const active = category === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      onPress={() => {
                        setCategory(c.id);
                        setOtherOpen(c.id === 'other_exp' || c.id === 'other_inc');
                      }}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active ? c.color + '33' : theme.card,
                          borderColor: active ? c.color : theme.border,
                        },
                      ]}
                    >
                      <Ionicons name={c.icon} size={18} color={c.color} />
                      <Text style={[styles.catText, { color: theme.text }]}>{c.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {isOther && otherOpen && (
                <>
                  <Text style={[styles.label, { color: theme.subtext }]}>OTHER CATEGORY NAME</Text>
                  <TextInput
                    value={customCat}
                    onChangeText={setCustomCat}
                    placeholder="e.g. Pet, Subscription, ..."
                    placeholderTextColor={theme.subtext}
                    autoFocus
                    onBlur={() => setOtherOpen(false)}
                    style={[styles.input, { color: theme.text, backgroundColor: theme.card, borderColor: theme.border }]}
                  />
                </>
              )}
              {isOther && !otherOpen && customCat ? (
                <Pressable onPress={() => setOtherOpen(true)}>
                  <View style={[styles.customChip, { borderColor: theme.accent, backgroundColor: theme.card }]}>
                    <Ionicons name="pencil" size={12} color={theme.accent} />
                    <Text style={[styles.customChipText, { color: theme.accent }]}>{customCat}</Text>
                  </View>
                </Pressable>
              ) : null}


              {period === 'Weekly' && type === 'expense' ? (
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.subtext }]}>FROM</Text>
                    <View style={[styles.dateField, { backgroundColor: theme.card, borderColor: errors.from ? theme.expense : theme.border }]}>
                      <Pressable onPress={() => setCalendarTarget('from')} hitSlop={6}>
                        <Ionicons name="calendar" size={18} color={theme.accent} />
                      </Pressable>
                      <TextInput
                        ref={fromRef}
                        value={from}
                        onChangeText={(v) => { setFrom(v); if (errors.from) setErrors({ ...errors, from: undefined }); }}
                        placeholder="YYYY-MM-DD"
                        placeholderTextColor={theme.subtext}
                        style={[styles.dateInput, { color: theme.text }]}
                      />
                    </View>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.label, { color: theme.subtext }]}>TILL (optional)</Text>
                    <View style={[styles.dateField, { backgroundColor: theme.card, borderColor: errors.till ? theme.expense : theme.border }]}>
                      <Pressable onPress={() => setCalendarTarget('till')} hitSlop={6}>
                        <Ionicons name="calendar" size={18} color={theme.accent} />
                      </Pressable>
                      <TextInput
                        ref={tillRef}
                        value={till}
                        onChangeText={(v) => { setTill(v); if (errors.till) setErrors({ ...errors, till: undefined }); }}
                        placeholder="defaults +7d"
                        placeholderTextColor={theme.subtext}
                        style={[styles.dateInput, { color: theme.text }]}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                <View>
                  <Text style={[styles.label, { color: theme.subtext }]}>DATE</Text>
                  <View style={[styles.dateField, { backgroundColor: theme.card, borderColor: errors.dateInput ? theme.expense : theme.border }]}>
                    <Pressable onPress={() => setCalendarTarget('date')} hitSlop={6}>
                      <Ionicons name="calendar" size={18} color={theme.accent} />
                    </Pressable>
                    <TextInput
                      ref={dateRef}
                      value={dateInput}
                      onChangeText={(v) => { setDateInput(v); if (errors.dateInput) setErrors({ ...errors, dateInput: undefined }); }}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={theme.subtext}
                      style={[styles.dateInput, { color: theme.text }]}
                    />
                  </View>
                </View>
              )}

              <Pressable onPress={submit} style={({ pressed }) => [{ marginTop: 18, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                <LinearGradient
                  colors={[theme.accent, theme.accent2]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={styles.submit}
                >
                  <Text style={styles.submitText}>Save Transaction</Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
          </View>
      </KeyboardAvoidingView>
      <Toast
        visible={toast}
        message="Please add your card or income before adding expenses"
        onHide={() => setToast(false)}
        duration={4000}
      />
      <Toast
        visible={limitToast}
        message={limitMsg}
        onHide={() => setLimitToast(false)}
        persistent
        position="top"
      />
      <CalendarPickerModal
        visible={!!calendarTarget}
        value={calendarTarget === 'from' ? from : calendarTarget === 'till' ? till : dateInput}
        onClose={() => setCalendarTarget(null)}
        onSelect={(v) => {
          if (calendarTarget === 'from') setFrom(v);
          else if (calendarTarget === 'till') setTill(v);
          else if (calendarTarget === 'date') setDateInput(v);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 8,
  },
  iconBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  title: { fontSize: 17, fontWeight: '800' },
  typeSwitch: { flexDirection: 'row', borderRadius: 999, padding: 4, borderWidth: 1, marginBottom: 12 },
  typeBtn: {
    paddingVertical: 9, borderRadius: 999,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  typeBtnActive: {
    borderRadius: 999,
    shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  typeGloss: {
    position: 'absolute', top: 1, left: 8, right: 8, height: '50%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  typeActive: { color: '#fff', fontWeight: '800', letterSpacing: 1 },
  typeInactive: { fontWeight: '700', letterSpacing: 1 },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginTop: 12, marginBottom: 6 },
  amountWrap: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16,
  },
  currency: { fontSize: 22, fontWeight: '700', marginRight: 6 },
  amountInput: { flex: 1, fontSize: 24, fontWeight: '800', padding: 0 },
  err: { fontSize: 12, marginTop: 6, marginLeft: 4 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  catChip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 12, borderWidth: 1, gap: 8,
  },
  catText: { fontSize: 13, fontWeight: '600' },
  labelRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 16, marginBottom: 8,
  },
  periodToggle: { flexDirection: 'row', borderRadius: 999, padding: 3, borderWidth: 1 },
  periodBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  amountPayRow: { flexDirection: 'row', alignItems: 'flex-start' },
  paySwitch: { flexDirection: 'row', borderRadius: 999, padding: 3, borderWidth: 1 },
  payBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 9, borderRadius: 999, gap: 4,
  },
  payText: { fontSize: 11, fontWeight: '800' },
  cardPick: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, gap: 8,
  },
  cardPickText: { flex: 1, fontSize: 13, fontWeight: '700' },
  cardPickBal: { fontSize: 12, fontWeight: '700' },
  customChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    borderWidth: 1.5, alignSelf: 'flex-start', marginTop: 12,
  },
  customChipText: { fontSize: 13, fontWeight: '700', marginLeft: 6 },
  periodText: { fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  input: {
    paddingHorizontal: 14, paddingVertical: 11, borderRadius: 12,
    borderWidth: 1, fontSize: 14, minHeight: 44, outlineStyle: 'none',
  },
  dateField: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, minHeight: 44,
  },
  dateInput: { flex: 1, fontSize: 14, paddingVertical: 11, outlineStyle: 'none' },
  submit: { borderRadius: 14, paddingVertical: 13, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '800', fontSize: 16, letterSpacing: 0.5 },
});
