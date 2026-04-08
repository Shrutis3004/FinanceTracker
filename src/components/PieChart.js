import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { G, Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

const polarToCartesian = (cx, cy, r, deg) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

// Stroke-based arc (no L to center) so we can use strokeLinecap="round"
// for soft, rounded slice ends.
const arcStrokePath = (cx, cy, r, startAngle, endAngle) => {
  if (endAngle - startAngle <= 0.01) return '';
  // Cap near-full sweep to avoid SVG arc rendering glitches at 360°
  const safeEnd = Math.min(endAngle, startAngle + 359.99);
  const start = polarToCartesian(cx, cy, r, safeEnd);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? 0 : 1;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
};

export default function PieChart({ data = [], size = 220, total = 0, label = 'Total', loop = false, interactive = false }) {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(0);
  const [activeSlice, setActiveSlice] = useState(null);
  const anim = useRef(new Animated.Value(0)).current;
  const listenerRef = useRef(null);

  useEffect(() => {
    setProgress(0);
    anim.setValue(0);
    if (listenerRef.current) anim.removeListener(listenerRef.current);
    listenerRef.current = anim.addListener(({ value }) => setProgress(value));

    let animation;
    if (loop) {
      // continuous in/out sweep until unmounted
      animation = Animated.loop(
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: 1200, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
          Animated.timing(anim, { toValue: 0, duration: 1200, easing: Easing.inOut(Easing.cubic), useNativeDriver: false }),
        ])
      );
    } else {
      animation = Animated.timing(anim, {
        toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: false,
      });
    }
    animation.start();
    return () => {
      animation && animation.stop();
      if (listenerRef.current) anim.removeListener(listenerRef.current);
    };
  }, [data.length, total, loop]);

  const cx = size / 2;
  const cy = size / 2;
  const stroke = size * 0.18; // donut thickness
  const r = size / 2 - stroke / 2 - 4; // mid-radius for the stroke arc
  const sum = data.reduce((s, d) => s + d.value, 0) || 1;

  let cursor = 0;
  const slices = data.map((d) => {
    const angle = (d.value / sum) * 360;
    const start = cursor;
    const end = cursor + angle;
    cursor = end;
    return { ...d, start, end };
  });

  return (
    <View style={[styles.wrap, { width: size, height: size, shadowColor: theme.accent }]}>
      <Svg width={size} height={size}>
        <Defs>
          {slices.map((s, i) => (
            <LinearGradient key={`g-${i}`} id={`slice-${i}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={s.color} stopOpacity="1" />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
              <Stop offset="1" stopColor={s.color} stopOpacity="1" />
            </LinearGradient>
          ))}
        </Defs>
        <G>
          {slices.map((s, i) => {
            const animEnd = s.start + (s.end - s.start) * progress;
            const isActive = activeSlice === i;
            const midAngle = (s.start + animEnd) / 2;
            const offset = isActive ? 12 : 0;
            const dx = offset * Math.cos(((midAngle - 90) * Math.PI) / 180);
            const dy = offset * Math.sin(((midAngle - 90) * Math.PI) / 180);
            const popR = isActive ? r + 4 : r;
            const popStroke = isActive ? stroke + 4 : stroke;
            const d = arcStrokePath(cx, cy, popR, s.start, animEnd);
            if (!d) return null;
            const onPress = interactive ? () => setActiveSlice(activeSlice === i ? null : i) : undefined;
            return (
              <G key={i} x={dx} y={dy}>
                <Path
                  d={d}
                  stroke={s.color}
                  strokeWidth={popStroke}
                  strokeLinecap="round"
                  fill="none"
                  onPress={onPress}
                />
                <Path
                  d={d}
                  stroke={`url(#slice-${i})`}
                  strokeWidth={popStroke}
                  strokeLinecap="round"
                  fill="none"
                  opacity={0.7}
                  onPress={onPress}
                />
                <Path
                  d={d}
                  stroke="rgba(255,255,255,0.55)"
                  strokeWidth={popStroke * 0.28}
                  strokeLinecap="round"
                  fill="none"
                  onPress={onPress}
                />
              </G>
            );
          })}
        </G>
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={[styles.label, { color: theme.subtext }]}>
          {activeSlice != null && slices[activeSlice]?.label ? slices[activeSlice].label : label}
        </Text>
        <Text style={[styles.total, { color: theme.text }]}>
          ₹{Number(activeSlice != null ? slices[activeSlice].value : total).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center', alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.45, shadowRadius: 18, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
  total: { fontSize: 22, fontWeight: '800', marginTop: 2 },
});
