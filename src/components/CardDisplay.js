import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useCards } from '../context/CardContext';
import { useFinance } from '../context/FinanceContext';
import ConfirmModal from './ConfirmModal';

const AnimatedLG = Animated.createAnimatedComponent(LinearGradient);

export default function CardDisplay({ card, remaining, onDeleted }) {
  const { theme } = useTheme();
  const { deleteCard } = useCards();
  const { archiveCardExpenses } = useFinance();
  const [confirm, setConfirm] = useState(false);
  const shift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(shift, {
        toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: false,
      })
    ).start();
  }, []);

  const x1 = shift.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const x2 = shift.interpolate({ inputRange: [0, 1], outputRange: [1, 2] });

  const fmt = (n) =>
    `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Mask card number to last 4 digits
  const last4 = (card.number || '').slice(-4);
  const masked = `•••• •••• •••• ${last4}`;

  // Darker shade derived from theme.accent for the gradient end
  const darken = (hex) => {
    const m = hex.replace('#', '');
    if (m.length !== 6) return hex;
    const r = Math.max(0, parseInt(m.slice(0, 2), 16) - 60);
    const g = Math.max(0, parseInt(m.slice(2, 4), 16) - 60);
    const b = Math.max(0, parseInt(m.slice(4, 6), 16) - 60);
    return `rgb(${r},${g},${b})`;
  };

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={[darken(theme.accent), theme.accent, theme.accent2 || theme.accent, darken(theme.accent)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        {/* Animated sheen overlay */}
        <Animated.View
          style={[
            styles.sheen,
            {
              transform: [{ translateX: shift.interpolate({ inputRange: [0, 1], outputRange: [-200, 400] }) }],
            },
          ]}
          pointerEvents="none"
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>

        <View style={styles.topRow}>
          <Text style={styles.bank}>FINANCE CARD</Text>
          <Pressable onPress={() => setConfirm(true)} style={styles.deleteBtn}>
            <Ionicons name="trash" size={16} color="#FF3B5C" />
          </Pressable>
        </View>

        <Text style={styles.number}>{masked}</Text>

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Card Holder</Text>
            <Text style={styles.value}>{card.holder}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>Expires</Text>
            <Text style={styles.value}>{card.expiry}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.row}>
          <View>
            <Text style={styles.label}>Limit</Text>
            <Text style={styles.value}>{fmt(card.limit)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.label}>Available</Text>
            <Text style={[styles.balance, remaining < 0 && { color: '#FFB4C2' }]}>{fmt(remaining)}</Text>
          </View>
        </View>
      </LinearGradient>
      <ConfirmModal
        visible={confirm}
        title="Delete this card?"
        message={`Card ending in ${(card.number || '').slice(-4)} will be removed permanently.`}
        confirmText="Delete Card"
        onConfirm={() => {
          setConfirm(false);
          archiveCardExpenses(card.id);
          deleteCard(card.id);
          onDeleted && onDeleted();
        }}
        onCancel={() => setConfirm(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 16 },
  card: {
    borderRadius: 22,
    padding: 22,
    minHeight: 200,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  sheen: {
    position: 'absolute', top: 0, bottom: 0, left: 0,
    width: 160,
    transform: [{ skewX: '-20deg' }],
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deleteBtn: {
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  bank: { color: '#FFFFFF', fontWeight: '800', letterSpacing: 1.5, fontSize: 13 },
  number: { color: '#FFFFFF', fontSize: 20, letterSpacing: 2.5, marginTop: 24, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  label: { color: '#FFFFFFAA', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 },
  value: { color: '#FFFFFF', fontWeight: '700', fontSize: 14, marginTop: 3 },
  balance: { color: '#FFFFFF', fontWeight: '800', fontSize: 18, marginTop: 3 },
  divider: { height: 1, backgroundColor: '#FFFFFF33', marginTop: 16 },
});
