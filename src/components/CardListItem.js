import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export default function CardListItem({ card, index = 0, remaining, onPress }) {
  const { theme } = useTheme();
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 300, delay: index * 40, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 300, delay: index * 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const last4 = (card.number || '').slice(-4);
  const masked = `•••• ${last4}`;
  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }], marginBottom: 10 }}>
      <Pressable onPress={onPress}>
        <View style={[styles.row, { backgroundColor: theme.accent + '1A', borderColor: theme.accent + '55' }]}>
          <View style={[styles.leftStrip, { backgroundColor: theme.accent }]} />
          <View style={styles.iconCircle}>
            <Ionicons name="card" size={20} color={theme.accent} />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={[styles.title, { color: theme.accent }]} numberOfLines={1}>
              CARD {masked}
            </Text>
            <Text style={[styles.sub, { color: theme.subtext }]} numberOfLines={1}>
              {card.holder} · Exp {card.expiry}
            </Text>
          </View>
          <View style={[styles.amountBadge, { backgroundColor: theme.bg }]}>
            <Text style={[styles.amount, { color: theme.accent }]}>{fmt(remaining)}</Text>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    paddingTop: 18,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  leftStrip: {
    position: 'absolute',
    left: 0, right: 0, top: 0,
    height: 6,
  },
  iconCircle: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center',
  },
  title: { fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  sub: { fontSize: 12, marginTop: 3 },
  amountBadge: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  amount: { fontSize: 14, fontWeight: '800' },
});
