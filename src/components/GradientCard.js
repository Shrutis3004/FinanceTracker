import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

export default function GradientCard({ balance, income, expense }) {
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, friction: 7, useNativeDriver: true }),
    ]).start();
  }, []);

  const fmt = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>
      <LinearGradient
        colors={['#A8E6B5', '#F4B6D0', '#7FE3D4']}
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.topRow}>
          <Text style={styles.bank}>ADRBank</Text>
          <View style={styles.chip}>
            <Ionicons name="wifi" size={14} color="#0E0E14" style={{ transform: [{ rotate: '90deg' }] }} />
          </View>
        </View>

        <Text style={styles.number}>8763 1111 2222 0303</Text>

        <View style={styles.bottomRow}>
          <View>
            <Text style={styles.label}>Card Holder Name</Text>
            <Text style={styles.value}>USER</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.label, { textAlign: 'right' }]}>Expired Date</Text>
            <Text style={styles.value}>10/28</Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View>
            <Text style={styles.label}>Balance</Text>
            <Text style={styles.balance}>{fmt(balance)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.label, { textAlign: 'right' }]}>This month</Text>
            <Text style={styles.sub}>
              <Text style={{ color: '#0a5440' }}>↑ {fmt(income)}</Text>
              {'   '}
              <Text style={{ color: '#8a1a3b' }}>↓ {fmt(expense)}</Text>
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 22,
    minHeight: 220,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bank: { color: '#0E0E14', fontWeight: '800', fontSize: 15 },
  chip: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#ffffffcc', alignItems: 'center', justifyContent: 'center' },
  number: { color: '#0E0E14', fontSize: 22, letterSpacing: 2.5, marginTop: 30, fontWeight: '700' },
  bottomRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  label: { color: '#0E0E1499', fontSize: 10, letterSpacing: 0.4 },
  value: { color: '#0E0E14', fontWeight: '800', fontSize: 14, marginTop: 3, letterSpacing: 1 },
  statsRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: '#0E0E1422',
  },
  balance: { color: '#0E0E14', fontSize: 22, fontWeight: '800', marginTop: 4 },
  sub: { color: '#0E0E14', fontSize: 12, marginTop: 4, fontWeight: '700' },
});
