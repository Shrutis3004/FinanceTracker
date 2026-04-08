import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Swipeable, RectButton } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import IncomeCard from './IncomeCard';
import CardDisplay from './CardDisplay';
import MonthPickerModal from './MonthPickerModal';
import Toast from './Toast';

// Swipeable wrapper that flips between an Income view and a Card view.
// - On Income view: swipe right reveals a "Card" action; tap it to switch to card view.
// - On Card view:   swipe right reveals an "Income" action; swipe left reveals a "Pick Card" action.
export default function SwipeableSourceCard({
  income,
  incomeRemaining,
  monthLabel,
  cards = [],
  cardRemainingFor,
  selectedCardId,
  onSelectCard,
  onSelectMonth,
  monthOptions = [],
  selectedMonthKey,
  view: viewProp,
  onViewChange,
  onDeleteIncome,
}) {
  const { theme } = useTheme();
  const [internalView, setInternalView] = useState('income');
  const view = viewProp ?? internalView;
  const setView = (v) => {
    setInternalView(v);
    onViewChange?.(v);
  };
  const [picker, setPicker] = useState(false);
  const [monthPicker, setMonthPicker] = useState(false);
  const [toast, setToast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const swipeRef = useRef(null);

  // Auto-close picker when leaving card view
  React.useEffect(() => {
    if (view !== 'card') setPicker(false);
  }, [view]);

  const close = () => swipeRef.current?.close();

  const goCard = () => {
    if (cards.length === 0) {
      setToastMsg('Card is not added. Please add a card first.');
      setToast(true);
      close();
      return;
    }
    setView('card');
    if (!selectedCardId) onSelectCard?.(cards[0].id);
    close();
  };
  const goIncome = () => {
    if ((monthOptions || []).length === 0) {
      setToastMsg('Income is not added. Please add income first.');
      setToast(true);
      close();
      return;
    }
    setView('income');
    close();
  };
  const openCardPicker = () => { setPicker(true); close(); };

  const renderRightActions = () => {
    // Only show "Pick" when there are multiple cards to choose between
    if (view === 'card' && cards.length > 1) {
      return (
        <RectButton onPress={openCardPicker} style={[styles.action, { backgroundColor: theme.accent }]}>
          <Ionicons name="card" size={20} color="#fff" />
          <Text style={styles.actionText}>Pick</Text>
        </RectButton>
      );
    }
    return null;
  };

  const renderLeftActions = () => {
    // Left side = appears when swiping right (content slides right) → reveals action on left
    if (view === 'income') {
      return (
        <RectButton onPress={goCard} style={[styles.action, styles.actionLeft, { backgroundColor: theme.accent }]}>
          <Ionicons name="card" size={20} color="#fff" />
          <Text style={styles.actionText}>Card</Text>
        </RectButton>
      );
    }
    if (view === 'card') {
      return (
        <RectButton onPress={goIncome} style={[styles.action, styles.actionLeft, { backgroundColor: '#1FA86A' }]}>
          <Ionicons name="cash" size={20} color="#fff" />
          <Text style={styles.actionText}>Income</Text>
        </RectButton>
      );
    }
    return null;
  };

  const selectedCard = cards.find((c) => c.id === selectedCardId) || cards[0];

  return (
    <View>
      <Swipeable
        ref={swipeRef}
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        overshootLeft={false}
        overshootRight={false}
        friction={2}
      >
        {view === 'income' ? (
          <IncomeCard
            income={income}
            remaining={incomeRemaining}
            monthLabel={monthLabel}
            onPress={() => monthOptions.length > 0 && setMonthPicker(true)}
            onDelete={onDeleteIncome}
          />
        ) : selectedCard ? (
          <CardDisplay card={selectedCard} remaining={cardRemainingFor(selectedCard)} />
        ) : null}
      </Swipeable>

      {/* Inline picker for cards */}
      {picker && cards.length > 0 && (
        <View style={[styles.pickerWrap, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.pickerHead}>
            <Text style={[styles.pickerTitle, { color: theme.text }]}>Select Card</Text>
            <Pressable onPress={() => setPicker(false)}><Ionicons name="close" size={18} color={theme.subtext} /></Pressable>
          </View>
          {cards.map((c) => {
            const sel = c.id === selectedCardId;
            const rem = cardRemainingFor(c);
            return (
              <Pressable key={c.id} onPress={() => { onSelectCard?.(c.id); setPicker(false); }}>
                <View style={[styles.pickerRow, { borderColor: sel ? theme.accent : theme.border }]}>
                  <Ionicons name="card" size={16} color={theme.accent} />
                  <Text style={[styles.pickerText, { color: theme.text }]}>•••• {(c.number || '').slice(-4)}</Text>
                  <Text style={[styles.pickerBal, { color: theme.subtext }]}>₹{rem.toLocaleString('en-IN')}</Text>
                  {sel && <Ionicons name="checkmark-circle" size={18} color={theme.accent} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <MonthPickerModal
        visible={monthPicker}
        options={monthOptions}
        selectedKey={selectedMonthKey}
        onSelect={(o) => onSelectMonth?.(o)}
        onClose={() => setMonthPicker(false)}
      />

      <Toast
        visible={toast}
        message={toastMsg}
        onHide={() => setToast(false)}
        persistent
        position="top"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    width: 90,
    justifyContent: 'center', alignItems: 'center',
    borderRadius: 18, marginLeft: 8,
  },
  actionLeft: { marginLeft: 0, marginRight: 8 },
  actionText: { color: '#fff', fontWeight: '800', fontSize: 12, marginTop: 4 },
  pickerWrap: {
    marginTop: 10, padding: 14, borderRadius: 16, borderWidth: 1.5,
  },
  pickerHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pickerTitle: { fontSize: 14, fontWeight: '800' },
  pickerRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5,
    marginTop: 6,
  },
  pickerText: { flex: 1, fontSize: 13, fontWeight: '700' },
  pickerBal: { fontSize: 12, fontWeight: '700' },
});
