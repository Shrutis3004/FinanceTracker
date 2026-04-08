import React, { useState, useEffect } from 'react';
import { Modal, View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useWeeks } from '../context/WeeksContext';

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isValidDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));

export default function AddWeekModal({ visible, onClose }) {
  const { theme } = useTheme();
  const { addWeek } = useWeeks();

  const [from, setFrom] = useState(todayISO());
  const [till, setTill] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setFrom(todayISO());
      setTill('');
      setError('');
    }
  }, [visible]);

  const submit = () => {
    setError('');
    if (!isValidDate(from)) return setError('From date must be YYYY-MM-DD');
    if (till && !isValidDate(till)) return setError('Till date must be YYYY-MM-DD');
    if (till && new Date(till) < new Date(from)) return setError('Till must be after From');
    addWeek(from, till || null);
    onClose?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.text }]}>Add Week</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={22} color={theme.subtext} />
            </Pressable>
          </View>

          <Text style={[styles.label, { color: theme.subtext }]}>FROM (YYYY-MM-DD)</Text>
          <TextInput
            value={from}
            onChangeText={setFrom}
            placeholder="2026-04-07"
            placeholderTextColor={theme.subtext}
            style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
          />

          <Text style={[styles.label, { color: theme.subtext }]}>TILL (optional — defaults to +7 days)</Text>
          <TextInput
            value={till}
            onChangeText={setTill}
            placeholder="leave empty for 7 days"
            placeholderTextColor={theme.subtext}
            style={[styles.input, { color: theme.text, backgroundColor: theme.bg, borderColor: theme.border }]}
          />

          {!!error && <Text style={[styles.err, { color: theme.expense }]}>{error}</Text>}

          <Pressable onPress={submit} style={({ pressed }) => [styles.cta, { backgroundColor: theme.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
            <Text style={styles.ctaText}>Save Week</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center', justifyContent: 'center', padding: 20,
  },
  card: { width: '100%', maxWidth: 380, borderRadius: 22, padding: 22, borderWidth: 1.5 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 11, fontWeight: '700', letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  input: {
    borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 14, outlineStyle: 'none',
  },
  err: { fontSize: 12, marginTop: 12 },
  cta: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 18 },
  ctaText: { color: '#fff', fontWeight: '800', fontSize: 15 },
});
