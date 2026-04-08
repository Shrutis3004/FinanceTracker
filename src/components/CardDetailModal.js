import React from 'react';
import { Modal, View, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CardDisplay from './CardDisplay';
import { useTheme } from '../theme/ThemeContext';

export default function CardDetailModal({ visible, onClose, card, remaining }) {
  const { theme } = useTheme();
  if (!card) return null;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.content}>
          <Pressable onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="close" size={20} color={theme.text} />
          </Pressable>
          <CardDisplay card={card} remaining={remaining} onDeleted={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center', alignItems: 'center', padding: 20,
  },
  content: { width: '100%', maxWidth: 420 },
  closeBtn: {
    alignSelf: 'flex-end',
    width: 38, height: 38, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, marginBottom: 8,
  },
});
