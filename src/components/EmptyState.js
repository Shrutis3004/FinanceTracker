import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

export default function EmptyState({ icon = 'wallet-outline', title, message }) {
  const { theme } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.bubble,
          {
            backgroundColor: theme.card,
            borderColor: theme.accent,
            borderWidth: 2,
            transform: [{ scale }],
            shadowColor: theme.accent,
            shadowOpacity: 0.7,
            shadowRadius: 20,
            shadowOffset: { width: 0, height: 0 },
            elevation: 12,
          },
        ]}
      >
        <Ionicons name={icon} size={42} color={theme.accent} />
      </Animated.View>
      <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
      <Text style={[styles.msg, { color: theme.subtext }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: 40 },
  bubble: {
    width: 92, height: 92, borderRadius: 46,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, marginBottom: 16,
  },
  title: { fontSize: 17, fontWeight: '700' },
  msg: { fontSize: 13, marginTop: 6, textAlign: 'center', paddingHorizontal: 30 },
});
