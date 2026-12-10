import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';

interface VentVideoPlayerProps {
  uri: string;
  durationSec?: number;
  autoPlay?: boolean;
  showNativeControls?: boolean;
  aspectRatio?: number;
}

export const VentVideoPlayer: React.FC<VentVideoPlayerProps> = ({
  uri,
  durationSec,
  autoPlay = false,
  showNativeControls = false,
  aspectRatio = 16 / 10,
}) => {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [isMuted, setIsMuted] = useState(!showNativeControls);

  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = !showNativeControls;
    if (autoPlay) {
      p.play();
    }
  });

  const handleTogglePlay = () => {
    if (isPlaying) {
      player.pause();
      setIsPlaying(false);
    } else {
      player.play();
      setIsPlaying(true);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    player.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const durationLabel =
    typeof durationSec === 'number' && durationSec > 0
      ? `${Math.min(5, Math.max(1, Math.round(durationSec)))}s clip`
      : '5s clip';

  return (
    <View style={[styles.container, { aspectRatio }]}>
      <VideoView
        style={styles.video}
        player={player as any}
        contentFit="cover"
        allowsFullscreen={showNativeControls}
        allowsPictureInPicture={false}
        nativeControls={showNativeControls}
      />

      {/* Top-Left 5s Clip Badge */}
      <View style={styles.durationBadge} pointerEvents="none">
        <Ionicons name="videocam" size={11} color="#FFFFFF" />
        <Text style={styles.durationBadgeText}>{durationLabel}</Text>
      </View>

      {!showNativeControls ? (
        <>
          <TouchableOpacity
            style={styles.centerOverlay}
            activeOpacity={0.85}
            onPress={handleTogglePlay}
          >
            {!isPlaying ? (
              <View style={styles.playCircle}>
                <Ionicons name="play" size={24} color="#FFFFFF" style={{ marginLeft: 3 }} />
              </View>
            ) : null}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.muteBtn}
            activeOpacity={0.8}
            onPress={handleToggleMute}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isMuted ? 'volume-mute' : 'volume-high'}
              size={14}
              color="#FFFFFF"
            />
          </TouchableOpacity>
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#090A10',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  durationBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 11, 18, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  durationBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
  },
  centerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(255, 47, 58, 0.88)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteBtn: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(10, 11, 18, 0.74)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
