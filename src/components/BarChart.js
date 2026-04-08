import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Ellipse, Line, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

// Stacked-ellipses bar chart (like the reference screenshot)
export default function BarChart({ data = [], width = 340, height = 280, yLabels = null, xTitle = 'Week', yTitle = 'Category' }) {
  const { theme } = useTheme();
  const [progress, setProgress] = useState(0);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    setProgress(0);
    anim.setValue(0);
    const sub = anim.addListener(({ value }) => setProgress(value));
    Animated.timing(anim, {
      toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false,
    }).start();
    return () => anim.removeListener(sub);
  }, [data.length, data.reduce((s, d) => s + d.value, 0)]);

  if (!data.length) return null;

  const padding = { top: 30, right: 20, bottom: 50, left: 78 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const max = Math.max(...data.map((d) => d.value), 1);
  // Round max up to a nicer number for grid
  const niceMax = Math.ceil(max / 5) * 5 || 5;

  const barW = Math.min(40, (chartW / data.length) * 0.55);
  const slotW = chartW / data.length;

  const ellipseRX = barW / 2;
  const ellipseRY = 5;
  const ellipseSpacing = 6;

  // grid lines: if yLabels provided use them, else numeric ticks
  const gridSteps = yLabels && yLabels.length ? Math.max(yLabels.length - 1, 1) : 4;
  const gridValues = Array.from({ length: gridSteps + 1 }, (_, i) => (niceMax * i) / gridSteps);
  const tickLabel = (i) => {
    if (yLabels && yLabels.length) {
      // index from bottom (i=0) to top (i=gridSteps), reverse so first label is at top
      const idx = gridSteps - i;
      return yLabels[idx] ?? '';
    }
    const v = gridValues[i];
    return v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : Math.round(v);
  };

  return (
    <View style={[styles.wrap, { width, height, shadowColor: theme.accent }]}>
      <Svg width={width} height={height}>
        <Defs>
          {data.map((d, i) => (
            <LinearGradient key={`g-${i}`} id={`barEllipse-${i}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={d.color} stopOpacity="1" />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
              <Stop offset="1" stopColor={d.color} stopOpacity="1" />
            </LinearGradient>
          ))}
        </Defs>

        {/* Horizontal grid lines + Y-axis labels */}
        {gridValues.map((v, i) => {
          const y = padding.top + chartH - (v / niceMax) * chartH;
          return (
            <React.Fragment key={`grid-${i}`}>
              <Line
                x1={padding.left}
                y1={y}
                x2={padding.left + chartW}
                y2={y}
                stroke={theme.border}
                strokeWidth="1"
                strokeDasharray="3,4"
              />
              <SvgText
                x={padding.left - 8}
                y={y + 3}
                fontSize="9"
                fontWeight="700"
                fill={theme.subtext}
                textAnchor="end"
              >
                {tickLabel(i)}
              </SvgText>
            </React.Fragment>
          );
        })}

        {data.map((d, i) => {
          const fullH = (d.value / niceMax) * chartH;
          const h = fullH * progress;
          // Number of ellipses to stack to fill the height
          const stepH = ellipseRY * 2 + ellipseSpacing;
          const count = Math.max(1, Math.floor(h / stepH));
          const cx = padding.left + i * slotW + slotW / 2;
          const baseY = padding.top + chartH - ellipseRY;

          return (
            <React.Fragment key={i}>
              {/* stacked ellipses */}
              {Array.from({ length: count }).map((_, k) => {
                const cy = baseY - k * stepH;
                return (
                  <Ellipse
                    key={k}
                    cx={cx}
                    cy={cy}
                    rx={ellipseRX}
                    ry={ellipseRY}
                    fill={`url(#barEllipse-${i})`}
                  />
                );
              })}
              {/* value label */}
              {progress > 0.6 && (
                <SvgText
                  x={cx}
                  y={baseY - count * stepH - 4}
                  fontSize="10"
                  fontWeight="800"
                  fill={theme.text}
                  textAnchor="middle"
                >
                  {Math.round(d.value)}
                </SvgText>
              )}
              {/* x-axis label */}
              <SvgText
                x={cx}
                y={padding.top + chartH + 18}
                fontSize="9"
                fontWeight="700"
                fill={theme.subtext}
                textAnchor="middle"
              >
                {d.label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* X-axis title (centered across full width) */}
        <SvgText
          x={width / 2}
          y={padding.top + chartH + 38}
          fontSize="11"
          fontWeight="800"
          fill={theme.accent}
          textAnchor="middle"
        >
          {xTitle}
        </SvgText>

        {/* Y-axis title (rotated, inside container) */}
        <SvgText
          x={32}
          y={padding.top + chartH / 2}
          fontSize="11"
          fontWeight="800"
          fill={theme.accent}
          textAnchor="middle"
          transform={`rotate(-90, 32, ${padding.top + chartH / 2})`}
        >
          {yTitle}
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'center', alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6,
  },
});
