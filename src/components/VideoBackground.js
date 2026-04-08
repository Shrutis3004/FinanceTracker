import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';

// Bundled video asset (require resolves at build time on native, becomes a URL on web)
const loginVideo = require('../../assets/login-bg-video.mp4');

// Top-level require so the hook below is always called in the same order.
let VideoModule = null;
if (Platform.OS !== 'web') {
  try { VideoModule = require('expo-video'); } catch {}
}

export default function VideoBackground({ overlayColor = 'transparent' }) {
  if (Platform.OS === 'web') return <WebVideo overlayColor={overlayColor} />;
  return <NativeVideo overlayColor={overlayColor} />;
}

function WebVideo({ overlayColor }) {
  const idRef = React.useRef('video-bg-' + Math.random().toString(36).slice(2, 8));
  const src = loginVideo?.uri || loginVideo || '/assets/login-bg-video.mp4';

  React.useEffect(() => {
    const id = idRef.current;
    const container = document.getElementById(id);
    if (!container) return;

    const video = document.createElement('video');
    video.src = typeof src === 'string' ? src : '';
    video.autoplay = true;
    video.loop = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    Object.assign(video.style, {
      position: 'absolute', top: '0', left: '0', width: '100%', height: '100%', objectFit: 'cover',
    });
    container.prepend(video);
    video.play().catch(() => {});

    let overlay;
    if (overlayColor && overlayColor !== 'transparent') {
      overlay = document.createElement('div');
      Object.assign(overlay.style, {
        position: 'absolute', top: '0', left: '0', width: '100%', height: '100%',
        backgroundColor: overlayColor, pointerEvents: 'none',
      });
      container.appendChild(overlay);
    }

    return () => {
      video.remove();
      if (overlay) overlay.remove();
    };
  }, [src, overlayColor]);

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]}
      nativeID={idRef.current}
    />
  );
}

function NativeVideo({ overlayColor }) {
  // If expo-video failed to load (e.g. dev/preview without the native module),
  // fall back to a clean white background — never a black screen.
  if (!VideoModule) {
    return <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]} />;
  }
  const { useVideoPlayer, VideoView } = VideoModule;
  const player = useVideoPlayer(loginVideo, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]}>
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        nativeControls={false}
        contentFit="cover"
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />
      {overlayColor && overlayColor !== 'transparent' && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor }]} />
      )}
    </View>
  );
}
