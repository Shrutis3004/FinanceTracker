import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Ellipse, Line, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';

// Grouped vertical bar chart:
// data: [{ label: 'Apr 07', bars: [{ value, color, category }] }]
// categories: [{ id, label, color }]  -> for legend / Y axis labels
export default function GroupedBarChart({ data = [], categories = [], width = 360, height = 320 }) {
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
  }, [data.length, JSON.stringify(data.map(d => d.bars.map(b => b.value)))]);

  if (!data.length) return null;

  const padding = { top: 28, right: 12, bottom: 40, left: 78 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;
  const allValues = data.flatMap((g) => g.bars.map((b) => b.value));
  const max = Math.max(...allValues, 1);

  const groupCount = data.length;
  const slotW = chartW / groupCount;
  const maxBarsInGroup = Math.max(...data.map((g) => g.bars.length), 1);
  const barW = Math.min(20, (slotW * 0.8) / maxBarsInGroup);

  const ellipseRY = 4;
  const ellipseSpacing = 5;
  const stepH = ellipseRY * 2 + ellipseSpacing;

  return (
    <View style={[styles.wrap, { width, height, shadowColor: theme.accent }]}>
      <Svg width={width} height={height}>
        <Defs>
          {categories.map((c, i) => (
            <LinearGradient key={`g-${i}`} id={`gbar-${c.id}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={c.color} stopOpacity="1" />
              <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
              <Stop offset="1" stopColor={c.color} stopOpacity="1" />
            </LinearGradient>
          ))}
        </Defs>

        {/* Y axis labels = category names with color dots */}
        {categories.map((c, i) => {
          const y = padding.top + 12 + i * 16;
          if (y > padding.top + chartH) return null;
          return (
            <React.Fragment key={`yl-${c.id}`}>
              <SvgText
                x={padding.left - 14}
                y={y + 3}
                fontSize="9"
                fontWeight="700"
                fill={c.color}
                textAnchor="end"
              >
                ● {c.label}
              </SvgText>
            </React.Fragment>
          );
        })}

        {/* Horizontal baseline */}
        <Line
          x1={padding.left}
          y1={padding.top + chartH}
          x2={padding.left + chartW}
          y2={padding.top + chartH}
          stroke={theme.border}
          strokeWidth="1"
        />

        {data.map((group, gi) => {
          const cx = padding.left + gi * slotW + slotW / 2;
          const innerStart = -((group.bars.length - 1) * barW) / 2;
          return (
            <React.Fragment key={gi}>
              {group.bars.map((b, bi) => {
                const fullH = (b.value / max) * chartH;
                const h = fullH * progress;
                const count = Math.max(1, Math.floor(h / stepH));
                const bcx = cx + innerStart + bi * barW;
                const baseY = padding.top + chartH - ellipseRY;
                return (
                  <React.Fragment key={`b-${gi}-${bi}`}>
                    {Array.from({ length: count }).map((_, k) => (
                      <Ellipse
                        key={k}
                        cx={bcx}
                        cy={baseY - k * stepH}
                        rx={barW / 2}
                        ry={ellipseRY}
                        fill={`url(#gbar-${b.category})`}
                      />
                    ))}
                    {progress > 0.6 && (
                      <SvgText
                        x={bcx}
                        y={baseY - count * stepH - 3}
                        fontSize="8"
                        fontWeight="800"
                        fill={theme.text}
                        textAnchor="middle"
                      >
                        {Math.round(b.value)}
                      </SvgText>
                    )}
                  </React.Fragment>
                );
              })}
              {/* X axis week date label */}
              <SvgText
                x={cx}
                y={padding.top + chartH + 18}
                fontSize="9"
                fontWeight="700"
                fill={theme.subtext}
                textAnchor="middle"
              >
                {group.label}
              </SvgText>
            </React.Fragment>
          );
        })}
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
