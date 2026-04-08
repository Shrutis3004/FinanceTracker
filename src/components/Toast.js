import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View, Pressable, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export default function Toast({ message, visible, onHide, duration = 3000, persistent = false, position = 'bottom' }) {
  const { theme } = useTheme();
  const slide = useRef(new Animated.Value(-60)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, friction: 8, useNativeDriver: true }),
    ]).start();
    if (persistent) return;
    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.timing(slide, { toValue: -60, duration: 220, useNativeDriver: true }),
      ]).start(() => onHide && onHide());
    }, duration);
    return () => clearTimeout(t);
  }, [visible, persistent]);

  if (!visible) return null;

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }),
      Animated.timing(slide, { toValue: -60, duration: 220, useNativeDriver: true }),
    ]).start(() => onHide && onHide());
  };

  const isTop = position === 'top';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleClose}>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            isTop ? styles.wrapTop : styles.wrap,
            { opacity: fade, transform: [{ translateY: slide }] },
          ]}
          pointerEvents="box-none"
        >
          <View style={[styles.toast, { backgroundColor: theme.card, borderColor: theme.accent }]}>
            <Ionicons name="information-circle" size={20} color={theme.accent} />
            <Text style={[styles.text, { color: theme.text }]}>{message}</Text>
            {persistent && (
              <Pressable onPress={handleClose} style={styles.closeBtn} hitSlop={10}>
                <Ionicons name="close" size={16} color={theme.subtext} />
              </Pressable>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 20, right: 20, bottom: 200,
    alignItems: 'center',
    zIndex: 99,
  },
  wrapTop: {
    position: 'absolute',
    top: 90, right: 16,
    maxWidth: 320,
    alignItems: 'flex-end',
    zIndex: 99,
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 16, borderWidth: 1.5,
    maxWidth: 300,
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  text: { marginLeft: 10, fontSize: 13, fontWeight: '600', flexShrink: 1 },
  closeBtn: { marginLeft: 10, padding: 2 },
});
