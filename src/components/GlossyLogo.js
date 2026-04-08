import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';

// Compute darker / lighter shades of a hex color
const shade = (hex, amount) => {
  const m = (hex || '#3BA8D4').replace('#', '');
  if (m.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, parseInt(m.slice(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(m.slice(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(m.slice(4, 6), 16) + amount));
  return `rgb(${r},${g},${b})`;
};

// Glossy circular logo: layered gradients to create a 3D, app-icon look.
export default function GlossyLogo({ size = 76, icon = 'trending-up', color }) {
  const { theme } = useTheme();
  const accent = color || theme.accent || '#3BA8D4';
  const dark = shade(accent, -60);
  const light = shade(accent, 60);
  const r = size / 2;
  return (
    <View style={[styles.shadowWrap, { width: size, height: size, borderRadius: r }]}>
      {/* Base gradient (dark → accent → light) */}
      <LinearGradient
        colors={[dark, accent, light]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: r }]}
      />
      {/* Inner border ring */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderRadius: r, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' },
        ]}
      />
      {/* Top glossy highlight */}
      <LinearGradient
        colors={['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.05)', 'rgba(255,255,255,0)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.6 }}
        style={{
          position: 'absolute',
          top: size * 0.06,
          left: size * 0.12,
          right: size * 0.12,
          height: size * 0.45,
          borderTopLeftRadius: r,
          borderTopRightRadius: r,
          borderBottomLeftRadius: r * 0.85,
          borderBottomRightRadius: r * 0.85,
        }}
      />
      {/* Soft side shine */}
      <View
        style={{
          position: 'absolute',
          top: size * 0.18,
          left: size * 0.12,
          width: size * 0.18,
          height: size * 0.55,
          borderRadius: size * 0.18,
          backgroundColor: 'rgba(255,255,255,0.18)',
          transform: [{ rotate: '-18deg' }],
        }}
      />
      {/* Centered finance icon */}
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Ionicons
          name={icon}
          size={size * 0.5}
          color="#fff"
          style={{
            textShadowColor: 'rgba(0,0,0,0.4)',
            textShadowOffset: { width: 0, height: 2 },
            textShadowRadius: 4,
          }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    overflow: 'hidden',
    backgroundColor: '#000',
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  center: { alignItems: 'center', justifyContent: 'center' },
});
