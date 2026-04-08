import React, { useRef, useEffect, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import ConfirmModal from './ConfirmModal';
import { Swipeable, RectButton } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { getCategory } from '../constants/categories';
import { useFinance } from '../context/FinanceContext';
import { useCards } from '../context/CardContext';

export default function TransactionItem({ tx, index = 0 }) {
  const { theme } = useTheme();
  const { deleteTransaction } = useFinance();
  const { cards } = useCards();
  const cat = getCategory(tx.type, tx.category);
  const [confirm, setConfirm] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(16)).current;
  const swipeRef = useRef(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 300, delay: index * 40, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 300, delay: index * 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleDelete = () => {
    setConfirm(true);
  };

  const renderRightActions = (progress, dragX) => {
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0.6],
      extrapolate: 'clamp',
    });
    return (
      <RectButton style={[styles.deleteAction, { backgroundColor: theme.expense }]} onPress={handleDelete}>
        <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
          <Ionicons name="trash" size={22} color="#fff" />
          <Text style={styles.deleteText}>Delete</Text>
        </Animated.View>
      </RectButton>
    );
  };

  const renderLeftActions = (progress, dragX) => {
    const scale = dragX.interpolate({
      inputRange: [0, 100],
      outputRange: [0.6, 1],
      extrapolate: 'clamp',
    });
    return (
      <RectButton style={[styles.deleteActionLeft, { backgroundColor: theme.expense }]} onPress={handleDelete}>
        <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
          <Ionicons name="trash" size={22} color="#fff" />
          <Text style={styles.deleteText}>Delete</Text>
        </Animated.View>
      </RectButton>
    );
  };

  const sign = tx.type === 'income' ? '+' : '-';
  const color = tx.type === 'income' ? theme.income : theme.expense;

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }], marginBottom: 10 }}>
      <Swipeable
        ref={swipeRef}
        renderRightActions={renderRightActions}
        renderLeftActions={renderLeftActions}
        overshootRight={false}
        overshootLeft={false}
        friction={2}
      >
        <View style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.leftStrip, { backgroundColor: tx.type === 'expense' ? cat.color : '#1FA86A' }]} />
          <View style={styles.iconCircle}>
            <Ionicons name={cat.icon} size={20} color={tx.type === 'expense' ? cat.color : '#1FA86A'} />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={[styles.title, { color: tx.type === 'expense' ? cat.color : '#1FA86A' }]} numberOfLines={1}>
              {(tx.customLabel || cat.label).toUpperCase()}
            </Text>
            <Text style={[styles.sub, { color: theme.subtext }]} numberOfLines={1}>
              {tx.note || (() => {
                const d = new Date(tx.date);
                const m = ['January','February','March','April','May','June','July','August','September','October','November','December'][d.getMonth()];
                return `${String(d.getDate()).padStart(2, '0')} ${m}`;
              })()}
            </Text>
          </View>
          {(() => {
            if (tx.type !== 'expense') return null;
            const src = tx.paymentSource || 'income';
            const isCard = src.startsWith('card-');
            let label = 'Income';
            if (isCard) {
              const cardId = src.slice(5);
              const card = cards.find((c) => c.id === cardId);
              label = card ? `•••• ${(card.number || '').slice(-4)}` : 'Card';
            }
            return (
              <View style={[styles.sourceBadge, { borderColor: theme.accent, backgroundColor: theme.accent + '1A', marginRight: 10 }]}>
                <Ionicons name={isCard ? 'card' : 'cash'} size={11} color={theme.accent} />
                <Text style={[styles.sourceText, { color: theme.accent }]}>{label}</Text>
              </View>
            );
          })()}
          <View style={[styles.amountBadge, { backgroundColor: theme.bg }]}>
            <Text style={[styles.amount, { color }]}>
              {sign}₹{Number(tx.amount).toLocaleString('en-IN')}
            </Text>
          </View>
        </View>
      </Swipeable>
      <ConfirmModal
        visible={confirm}
        title="Delete this transaction?"
        message={`${(tx.customLabel || cat.label)} · ${tx.note || ''}`}
        confirmText="Delete"
        onConfirm={() => {
          setConfirm(false);
          swipeRef.current?.close();
          deleteTransaction(tx.id);
        }}
        onCancel={() => {
          setConfirm(false);
          swipeRef.current?.close();
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    paddingLeft: 18,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  leftStrip: {
    position: 'absolute',
    left: 0, top: 0, bottom: 0,
    width: 6,
  },
  iconCircle: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  title: { fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  sub: { fontSize: 12, marginTop: 3 },
  amountBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  sourceBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 999, borderWidth: 1,
  },
  sourceText: { fontSize: 10, fontWeight: '800' },
  amount: { fontSize: 14, fontWeight: '800' },
  deleteAction: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 90,
    borderRadius: 16,
    marginLeft: 8,
  },
  deleteActionLeft: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 90,
    borderRadius: 16,
    marginRight: 8,
  },
  deleteText: { color: '#fff', fontSize: 11, fontWeight: '700', marginTop: 4 },
});
