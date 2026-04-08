import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFinance } from '../context/FinanceContext';
import ConfirmModal from './ConfirmModal';

export default function IncomeCard({ income, remaining, monthLabel, onPress, onDelete }) {
  const { deleteAllIncome } = useFinance();
  const [confirm, setConfirm] = useState(false);
  const handleDelete = () => {
    if (onDelete) onDelete();
    else deleteAllIncome();
  };
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, friction: 7, useNativeDriver: true }),
    ]).start();
  }, []);

  const fmt = (n) =>
    `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const exhausted = remaining <= 0;

  return (
    <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }], marginTop: 16 }}>
      <Pressable onPress={onPress}>
      <LinearGradient
        colors={['#0E5C3F', '#1FA86A', '#3DDC97']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <Pressable onPress={() => setConfirm(true)} style={styles.deleteBtn}>
          <Ionicons name="trash" size={16} color="#FF3B5C" />
        </Pressable>
        {monthLabel && (
          <View style={styles.monthChip}>
            <Ionicons name="calendar" size={11} color="#fff" />
            <Text style={styles.monthChipText}>{monthLabel}</Text>
            <Ionicons name="chevron-down" size={12} color="#fff" />
          </View>
        )}
        <View style={styles.row}>
          <View style={styles.iconWrap}>
            <Ionicons name="cash" size={22} color="#0E5C3F" />
          </View>
          <View style={{ flex: 1, marginLeft: 14 }}>
            <Text style={styles.label}>Income Available</Text>
            <Text style={styles.value}>{fmt(remaining)}</Text>
          </View>
        </View>
        {exhausted && (
          <Text style={styles.exhausted}>Income exhausted · expenses now charged to card</Text>
        )}
      </LinearGradient>
      </Pressable>
      <ConfirmModal
        visible={confirm}
        title="Delete this income?"
        message={monthLabel ? `Income for ${monthLabel} will be removed.` : 'Income will be removed.'}
        confirmText="Delete Income"
        onConfirm={() => { setConfirm(false); handleDelete(); }}
        onCancel={() => setConfirm(false)}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  deleteBtn: {
    position: 'absolute', top: 12, right: 12,
    width: 30, height: 30, borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
    zIndex: 5,
  },
  monthChip: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.25)', marginBottom: 12, gap: 5,
  },
  monthChipText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconWrap: {
    width: 46, height: 46, borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 2 },
  },
  label: { color: '#FFFFFFCC', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
  labelSmall: { color: '#FFFFFFCC', fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.8 },
  value: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', marginTop: 3 },
  totalIncome: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', marginTop: 3 },
  exhausted: {
    marginTop: 12, color: '#FFE5E5',
    fontSize: 11, fontWeight: '700', letterSpacing: 0.4,
  },
});
