import React, { useEffect, useRef } from 'react';
import { View, Platform } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';

const ORDER = ['Home', 'Balances', 'Profile'];

export default function SwipeTabs({ name, children }) {
  const navigation = useNavigation();
  const containerRef = useRef(null);

  // Web: classic touch events. Natural mobile pattern:
  //   drag left  → next tab (Home → Balances → Profile)
  //   drag right → previous tab
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = containerRef.current;
    if (!node) return;

    let startX = 0, startY = 0, maxDy = 0, tracking = false;

    const onStart = (e) => {
      const t = e.touches ? e.touches[0] : e;
      if (!t) return;
      tracking = true;
      startX = t.clientX;
      startY = t.clientY;
      maxDy = 0;
    };

    const onMove = (e) => {
      if (!tracking) return;
      const t = e.touches ? e.touches[0] : e;
      if (!t) return;
      const dy = Math.abs(t.clientY - startY);
      if (dy > maxDy) maxDy = dy;
    };

    const onEnd = (e) => {
      if (!tracking) return;
      tracking = false;
      const t = (e.changedTouches && e.changedTouches[0]) || e;
      if (!t || typeof t.clientX !== 'number') return;
      const dx = t.clientX - startX;
      const dy = (t.clientY ?? startY) - startY;
      // ignore mostly-vertical motion
      if (maxDy > 25) return;
      if (Math.abs(dx) < 60) return;
      if (Math.abs(dx) < Math.abs(dy) * 2) return;
      const idx = ORDER.indexOf(name);
      if (idx === -1) return;
      // natural: swipe left = next tab (idx + 1), swipe right = previous (idx - 1)
      const next = dx < 0 ? idx + 1 : idx - 1;
      if (next < 0 || next >= ORDER.length) return;
      navigation.jumpTo(ORDER[next]);
    };

    node.addEventListener('touchstart', onStart, { passive: true });
    node.addEventListener('touchmove', onMove, { passive: true });
    node.addEventListener('touchend', onEnd);
    node.addEventListener('touchcancel', () => { tracking = false; });

    return () => {
      node.removeEventListener('touchstart', onStart);
      node.removeEventListener('touchmove', onMove);
      node.removeEventListener('touchend', onEnd);
    };
  }, [name, navigation]);

  if (Platform.OS === 'web') {
    return (
      <View
        ref={containerRef}
        style={{ flex: 1, touchAction: 'pan-y', overscrollBehaviorX: 'contain' }}
      >
        {children}
      </View>
    );
  }

  // Native: same natural pattern via RNGH
  const swipe = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .failOffsetY([-15, 15])
    .runOnJS(true)
    .onEnd((e) => {
      const dx = e.translationX;
      const vx = e.velocityX;
      if (Math.abs(dx) < 50 && Math.abs(vx) < 500) return;
      const idx = ORDER.indexOf(name);
      if (idx === -1) return;
      const next = dx < 0 ? idx + 1 : idx - 1;
      if (next < 0 || next >= ORDER.length) return;
      navigation.jumpTo(ORDER[next]);
    });

  return (
    <GestureDetector gesture={swipe}>
      <View style={{ flex: 1 }}>{children}</View>
    </GestureDetector>
  );
}
