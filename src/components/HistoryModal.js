import React from 'react';
import { Modal, View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useFinance } from '../context/FinanceContext';
import { getCategory } from '../constants/categories';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const fmtAmt = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const fmtDate = (iso) => {
  const d = new Date(iso);
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export default function HistoryModal({ visible, onClose }) {
  const { theme } = useTheme();
  const { transactions } = useFinance();

  const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: theme.bg, borderColor: theme.accent }]}>
          <View style={styles.headerRow}>
            <Text style={[styles.title, { color: theme.text }]}>Transaction History</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={22} color={theme.subtext} />
            </Pressable>
          </View>

          {sorted.length === 0 ? (
            <Text style={[styles.empty, { color: theme.subtext }]}>No transactions yet</Text>
          ) : (
            <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
              {sorted.map((t) => {
                const cat = getCategory(t.type, t.category);
                const isIncome = t.type === 'income';
                const color = isIncome ? '#1FA86A' : (cat?.color || theme.expense);
                const label = (t.customLabel || cat?.label || '').toString();
                return (
                  <View key={t.id} style={[styles.row, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <View style={[styles.iconCircle, { backgroundColor: color + '22' }]}>
                      <Ionicons name={cat?.icon || 'cash'} size={18} color={color} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={[styles.label, { color }]} numberOfLines={1}>
                        {label.toUpperCase()}
                      </Text>
                      <Text style={[styles.dateText, { color: theme.subtext }]} numberOfLines={1}>
                        {fmtDate(t.date)}
                      </Text>
                    </View>
                    <Text style={[styles.amount, { color }]}>
                      {isIncome ? `+${fmtAmt(t.amount)}` : fmtAmt(t.amount)}
                    </Text>
                  </View>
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
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center', justifyContent: 'center', padding: 20,
  },
  card: {
    width: '100%', maxWidth: 420, borderRadius: 22, padding: 18,
    borderWidth: 1.5,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '800' },
  empty: { fontSize: 13, textAlign: 'center', paddingVertical: 30 },
  row: {
    flexDirection: 'row', alignItems: 'center',
    padding: 12, borderRadius: 14, borderWidth: 1, marginBottom: 8,
  },
  iconCircle: {
    width: 38, height: 38, borderRadius: 19,
    alignItems: 'center', justifyContent: 'center',
  },
  label: { fontSize: 13, fontWeight: '800', letterSpacing: 0.3 },
  dateText: { fontSize: 11, marginTop: 2 },
  amount: { fontSize: 14, fontWeight: '800' },
});
