import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../theme/theme';

interface GlassSurfaceProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  radius?: number;
  variant?: 'default' | 'strong' | 'pill' | 'accent';
}

export const GlassSurface: React.FC<GlassSurfaceProps> = ({
  children,
  style,
  contentStyle,
  intensity = 56,
  radius = 22,
  variant = 'default',
}) => {
  const { isDark, theme } = useTheme();

  const overlayColor =
    variant === 'accent'
      ? isDark
        ? 'rgba(114, 221, 225, 0.14)'
        : 'rgba(47, 175, 192, 0.12)'
      : variant === 'strong'
        ? isDark
          ? 'rgba(16, 15, 24, 0.68)'
          : 'rgba(255, 255, 255, 0.82)'
        : isDark
          ? 'rgba(22, 20, 32, 0.54)'
          : 'rgba(255, 255, 255, 0.72)';

  const borderColor =
    variant === 'accent'
      ? isDark
        ? 'rgba(114, 221, 225, 0.36)'
        : 'rgba(47, 175, 192, 0.32)'
      : isDark
        ? 'rgba(255, 255, 255, 0.16)'
        : 'rgba(255, 255, 255, 0.85)';

  return (
    <View
      style={[
        styles.shell,
        {
          borderRadius: radius,
          borderColor,
          backgroundColor: Platform.OS === 'ios' ? 'transparent' : overlayColor,
          shadowColor: theme.colors.overlay,
        },
        style,
      ]}
    >
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={intensity}
          tint={isDark ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: radius,
            backgroundColor: overlayColor,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.topSpecularRim,
          {
            borderTopLeftRadius: radius,
            borderTopRightRadius: radius,
            borderTopColor: isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.95)',
          },
        ]}
      />
      <View style={contentStyle}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    overflow: 'hidden',
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 6,
  },
  topSpecularRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1.5,
    borderTopWidth: StyleSheet.hairlineWidth * 1.5,
  },
});
