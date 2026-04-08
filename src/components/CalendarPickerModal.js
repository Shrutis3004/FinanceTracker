import React, { useState, useEffect } from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['S','M','T','W','T','F','S'];

const parseYMD = (s) => {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date();
  const d = new Date(s);
  return isNaN(d) ? new Date() : d;
};

const fmt = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function CalendarPickerModal({ visible, value, onClose, onSelect }) {
  const { theme } = useTheme();
  const [view, setView] = useState(parseYMD(value));

  useEffect(() => {
    if (visible) setView(parseYMD(value));
  }, [visible, value]);

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const selected = parseYMD(value);
  const isSelected = (d) =>
    d && selected.getFullYear() === year && selected.getMonth() === month && selected.getDate() === d;

  const today = new Date();
  const isToday = (d) =>
    d && today.getFullYear() === year && today.getMonth() === month && today.getDate() === d;

  const prev = () => setView(new Date(year, month - 1, 1));
  const next = () => setView(new Date(year, month + 1, 1));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.headerRow}>
            <Pressable onPress={prev} style={styles.arrow}>
              <Ionicons name="chevron-back" size={20} color={theme.text} />
            </Pressable>
            <Text style={[styles.title, { color: theme.text }]}>{MONTHS[month]} {year}</Text>
            <Pressable onPress={next} style={styles.arrow}>
              <Ionicons name="chevron-forward" size={20} color={theme.text} />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((w, i) => (
              <Text key={i} style={[styles.weekDay, { color: theme.subtext }]}>{w}</Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((d, i) => {
              const sel = isSelected(d);
              const tod = isToday(d);
              return (
                <Pressable
                  key={i}
                  disabled={!d}
                  onPress={() => {
                    if (!d) return;
                    onSelect?.(fmt(new Date(year, month, d)));
                    onClose?.();
                  }}
                  style={styles.cell}
                >
                  {d ? (
                    <View style={[
                      styles.cellInner,
                      sel && { backgroundColor: theme.accent },
                      !sel && tod && { borderColor: theme.accent, borderWidth: 1.5 },
                    ]}>
                      <Text style={[styles.cellText, { color: sel ? '#fff' : theme.text }]}>{d}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.65)',
    alignItems: 'center', justifyContent: 'center', padding: 22,
  },
  card: {
    width: '100%', maxWidth: 360, borderRadius: 22, padding: 18,
    borderWidth: 1.5,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '800' },
  arrow: { padding: 6 },
  weekRow: { flexDirection: 'row', marginBottom: 6 },
  weekDay: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  cellInner: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center',
  },
  cellText: { fontSize: 13, fontWeight: '700' },
});
