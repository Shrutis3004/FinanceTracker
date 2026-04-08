import React from 'react';
import { Modal, View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function MonthPickerModal({ visible, onClose, options = [], selectedKey, onSelect }) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.text }]}>Select Month</Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={20} color={theme.subtext} />
            </Pressable>
          </View>
          {options.length === 0 ? (
            <Text style={[styles.empty, { color: theme.subtext }]}>No income added yet for any month.</Text>
          ) : (
            <ScrollView style={{ maxHeight: 320 }}>
              {options.map((o) => {
                const selected = o.key === selectedKey;
                const label = `${MONTHS[o.month]} ${o.year}`;
                return (
                  <Pressable key={o.key} onPress={() => { onSelect?.(o); onClose?.(); }}>
                    <View style={[
                      styles.row,
                      { borderColor: selected ? theme.accent : theme.border, backgroundColor: selected ? theme.accent + '1A' : 'transparent' },
                    ]}>
                      <Ionicons name="calendar" size={16} color={theme.accent} />
                      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
                      <Text style={[styles.amount, { color: theme.subtext }]}>
                        ₹{Number(o.total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </Text>
                      {selected && <Ionicons name="checkmark-circle" size={18} color={theme.accent} />}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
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
    width: '100%', maxWidth: 360, borderRadius: 22, padding: 20,
    borderWidth: 1.5,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '800' },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12,
    borderWidth: 1.5, marginBottom: 8, gap: 10,
  },
  label: { flex: 1, fontSize: 14, fontWeight: '700' },
  amount: { fontSize: 13, fontWeight: '700' },
  empty: { fontSize: 13, textAlign: 'center', paddingVertical: 20 },
});
