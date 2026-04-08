import React, { useEffect, useRef, useState } from 'react';
import {
  Modal, View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, Animated, Easing,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useCards } from '../context/CardContext';

export default function AddCardModal({ visible, onClose }) {
  const { theme } = useTheme();
  const { addCard } = useCards();

  const [number, setNumber] = useState('');
  const [holder, setHolder] = useState('');
  const [expiry, setExpiry] = useState('');
  const [limit, setLimit] = useState('');
  const [error, setError] = useState('');

  // Animated rotating glossy border
  const spin = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible) return;
    spin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1, duration: 4000, easing: Easing.linear, useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [visible]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  const reset = () => {
    setNumber(''); setHolder(''); setExpiry(''); setLimit(''); setError('');
  };

  const submit = () => {
    setError('');
    const digits = number.replace(/\s/g, '');
    if (digits.length !== 16) return setError('Card number must be exactly 16 digits');
    if (!holder.trim()) return setError('Enter card holder name');
    if (!/^\d{2}\/\d{2}$/.test(expiry)) return setError('Expiry must be MM/YY');
    const [mm, yy] = expiry.split('/').map((s) => parseInt(s, 10));
    if (mm < 1 || mm > 12) return setError('Expiry month must be between 01 and 12');
    const now = new Date();
    const curYear = now.getFullYear() % 100;
    const curMonth = now.getMonth() + 1;
    if (yy < curYear || (yy === curYear && mm < curMonth)) {
      return setError('Expiry date cannot be in the past');
    }
    if (!limit || isNaN(parseFloat(limit)) || parseFloat(limit) <= 0) return setError('Enter a valid limit');
    addCard({
      number: digits,
      holder: holder.trim().toUpperCase(),
      expiry,
      limit: parseFloat(limit),
    });
    reset();
    onClose?.();
  };

  const formatNumber = (v) => v.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
  const formatExpiry = (v) => {
    const d = v.replace(/\D/g, '').slice(0, 4);
    return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={[styles.borderWrap, { shadowColor: theme.accent }]}>
            {/* Animated rotating gradient ring */}
            <Animated.View style={[styles.ring, { transform: [{ rotate }] }]}>
              <LinearGradient
                colors={[theme.accent, '#62c1e5', '#a0d9ef', theme.accent, '#0E5C82', theme.accent]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            <View style={[styles.card, { backgroundColor: theme.card }]}>
              <View style={styles.headerRow}>
                <Text style={[styles.title, { color: theme.text }]}>Add Card</Text>
                <Pressable onPress={() => { reset(); onClose?.(); }}>
                  <Ionicons name="close" size={22} color={theme.subtext} />
                </Pressable>
              </View>

              <Text style={[styles.label, { color: theme.subtext }]}>CARD NUMBER</Text>
              <TextInput
                value={number}
                onChangeText={(v) => setNumber(formatNumber(v))}
                placeholder="1234 5678 9012 3456"
                placeholderTextColor={theme.subtext}
                keyboardType="number-pad"
                style={[styles.input, { color: theme.text, backgroundColor: theme.bg }]}
              />

              <Text style={[styles.label, { color: theme.subtext }]}>CARD HOLDER NAME</Text>
              <TextInput
                value={holder}
                onChangeText={setHolder}
                placeholder="JOHN DOE"
                placeholderTextColor={theme.subtext}
                autoCapitalize="characters"
                style={[styles.input, { color: theme.text, backgroundColor: theme.bg }]}
              />

              <View style={styles.row}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[styles.label, { color: theme.subtext }]}>EXPIRY</Text>
                  <TextInput
                    value={expiry}
                    onChangeText={(v) => setExpiry(formatExpiry(v))}
                    placeholder="MM/YY"
                    placeholderTextColor={theme.subtext}
                    keyboardType="number-pad"
                    style={[styles.input, { color: theme.text, backgroundColor: theme.bg }]}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={[styles.label, { color: theme.subtext }]}>LIMIT (₹)</Text>
                  <TextInput
                    value={limit}
                    onChangeText={(v) => setLimit(v.replace(/[^0-9.]/g, ''))}
                    placeholder="50000"
                    placeholderTextColor={theme.subtext}
                    keyboardType="decimal-pad"
                    style={[styles.input, { color: theme.text, backgroundColor: theme.bg }]}
                  />
                </View>
              </View>

              {!!error && <Text style={[styles.err, { color: theme.expense }]}>{error}</Text>}

              <Pressable onPress={submit} style={({ pressed }) => [{ marginTop: 18, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
                <LinearGradient
                  colors={[theme.accent, '#62c1e5', '#a0d9ef']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={styles.cta}
                >
                  <Text style={styles.ctaText}>Save Card</Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const RING_PAD = 3;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center', justifyContent: 'center', padding: 20,
  },
  borderWrap: {
    width: '100%', maxWidth: 420, borderRadius: 24,
    padding: RING_PAD, overflow: 'hidden',
    shadowOpacity: 0.6, shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 }, elevation: 12,
  },
  ring: {
    ...StyleSheet.absoluteFillObject,
    width: '200%', height: '200%',
    left: '-50%', top: '-50%',
  },
  card: {
    borderRadius: 22, padding: 22,
  },
  headerRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  input: {
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14,
    outlineStyle: 'none',
  },
  row: { flexDirection: 'row' },
  err: { fontSize: 12, marginTop: 12 },
  cta: { borderRadius: 12, paddingVertical: 14, alignItems: 'center' },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
