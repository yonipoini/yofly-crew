import { Platform, Vibration } from 'react-native';
import { createVideoPlayer, VideoPlayer } from 'expo-video';

const POP_SOUND = require('../../assets/sounds/vent-pop.wav');
const TAP_SOUND = require('../../assets/sounds/vent-tap.wav');
const WHOOSH_SOUND = require('../../assets/sounds/vent-whoosh.wav');

type SoundKind = 'pop' | 'tap' | 'whoosh';

const players: Partial<Record<SoundKind, VideoPlayer>> = {};
let soundEnabled = true;

const getPlayer = (kind: SoundKind): VideoPlayer | null => {
  if (Platform.OS === 'web') return null;
  if (players[kind]) return players[kind] || null;

  try {
    const source =
      kind === 'pop' ? POP_SOUND : kind === 'tap' ? TAP_SOUND : WHOOSH_SOUND;
    const player = createVideoPlayer(source);
    player.loop = false;
    player.muted = false;
    player.volume = kind === 'pop' ? 0.72 : kind === 'tap' ? 0.52 : 0.45;
    player.audioMixingMode = 'mixWithOthers';
    players[kind] = player;
    return player;
  } catch {
    return null;
  }
};

const triggerNativeHaptic = (style: 'light' | 'medium' | 'success') => {
  try {
    const expoHaptics = (globalThis as any)?.expo?.modules?.ExpoHaptics;
    if (expoHaptics) {
      if (style === 'success' && typeof expoHaptics.notificationAsync === 'function') {
        void expoHaptics.notificationAsync('success');
        return;
      }
      if (typeof expoHaptics.impactAsync === 'function') {
        void expoHaptics.impactAsync(style === 'medium' ? 'medium' : 'light');
        return;
      }
    }
  } catch {
    // Fall through to React Native Vibration
  }

  try {
    if (Platform.OS === 'android') {
      Vibration.vibrate(style === 'success' ? [0, 18, 45, 28] : style === 'medium' ? 20 : 10);
    } else if (Platform.OS === 'ios' && style !== 'light') {
      // On iOS, standard Vibration.vibrate() gives a noticeable tactile pulse reserved for upvotes & bursts
      Vibration.vibrate();
    }
  } catch {
    // Non-fatal on devices without vibrator
  }
};

const playSound = (kind: SoundKind) => {
  if (!soundEnabled) return;
  try {
    const player = getPlayer(kind);
    if (!player) return;
    player.currentTime = 0;
    player.play();
  } catch {
    // Ignore transient audio playback errors
  }
};

export const VentFeedbackService = {
  isSoundEnabled(): boolean {
    return soundEnabled;
  },

  setSoundEnabled(enabled: boolean) {
    soundEnabled = enabled;
  },

  preload() {
    getPlayer('pop');
    getPlayer('tap');
    getPlayer('whoosh');
  },

  onCardFocus() {
    triggerNativeHaptic('light');
    playSound('tap');
  },

  onUpvote(isNowUpvoted: boolean) {
    triggerNativeHaptic(isNowUpvoted ? 'success' : 'light');
    playSound(isNowUpvoted ? 'pop' : 'tap');
  },

  onSwipe() {
    triggerNativeHaptic('light');
    playSound('whoosh');
  },

  onShare() {
    triggerNativeHaptic('light');
    playSound('tap');
  },
};
