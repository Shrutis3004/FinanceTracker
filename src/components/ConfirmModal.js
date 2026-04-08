import React from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export default function ConfirmModal({
  visible,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  destructive = true,
}) {
  const { theme } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.accent }]}>
          <View style={[styles.iconWrap, { backgroundColor: (destructive ? '#FF3B5C' : theme.accent) + '22' }]}>
            <Ionicons name={destructive ? 'warning' : 'help-circle'} size={26} color={destructive ? '#FF3B5C' : theme.accent} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.message, { color: theme.subtext }]}>{message}</Text>
          <View style={styles.row}>
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [styles.btn, styles.cancelBtn, { borderColor: theme.border, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <Text style={[styles.cancelText, { color: theme.text }]}>{cancelText}</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => [styles.btn, { backgroundColor: destructive ? '#FF3B5C' : theme.accent, transform: [{ scale: pressed ? 0.97 : 1 }] }]}
            >
              <Text style={styles.confirmText}>{confirmText}</Text>
            </Pressable>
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
    width: '100%', maxWidth: 360, borderRadius: 22, padding: 22,
    borderWidth: 1.5, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 16,
  },
  iconWrap: {
    width: 56, height: 56, borderRadius: 28,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  message: { fontSize: 13, textAlign: 'center', marginTop: 6, marginBottom: 18, lineHeight: 18 },
  row: { flexDirection: 'row', gap: 10, width: '100%' },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { borderWidth: 1, backgroundColor: 'transparent' },
  cancelText: { fontWeight: '800', fontSize: 14 },
  confirmText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});
