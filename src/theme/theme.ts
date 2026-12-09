import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEYS = {
  mode: 'yofly.theme-mode',
  onboarding: 'yofly.onboarding-complete',
};

const themeTokens = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  roundness: {
    sm: 10,
    md: 18,
    lg: 26,
    full: 999,
  },
};

const darkTheme = {
  ...themeTokens,
  colors: {
    background: '#06070B',
    surface: 'rgba(24, 23, 33, 0.78)',
    primary: '#D96BE8',
    secondary: '#9C7AEF',
    accent: '#72DDE1',
    text: '#F7F2F8',
    textMuted: '#A99FAE',
    border: 'rgba(255,255,255,0.14)',
    error: '#F97066',
    success: '#58D68D',
    overlay: 'rgba(0,0,0,0.74)',
    cardSoft: 'rgba(30, 26, 42, 0.72)',
    input: 'rgba(16, 16, 24, 0.82)',
    glass: 'rgba(22, 22, 34, 0.56)',
    glassBorder: 'rgba(255,255,255,0.18)',
  },
  gradients: {
    primary: ['#B66DE6', '#D96BE8'],
    accent: ['#72DDE1', '#5CC5CF'],
  },
};

const lightTheme = {
  ...themeTokens,
  colors: {
    background: '#F7F5FA',
    surface: 'rgba(255, 255, 255, 0.86)',
    primary: '#C957D8',
    secondary: '#7C66D9',
    accent: '#2FAFC0',
    text: '#17121A',
    textMuted: '#6D6475',
    border: 'rgba(148, 134, 164, 0.24)',
    error: '#D64F45',
    success: '#2E9F67',
    overlay: 'rgba(15,23,42,0.35)',
    cardSoft: 'rgba(248, 242, 252, 0.84)',
    input: 'rgba(244, 239, 248, 0.9)',
    glass: 'rgba(255, 255, 255, 0.72)',
    glassBorder: 'rgba(255, 255, 255, 0.9)',
  },
  gradients: {
    primary: ['#DFA1E8', '#F2C3EE'],
    accent: ['#9DE8EC', '#D9F7F8'],
  },
};

const themes = {
  dark: darkTheme,
  light: lightTheme,
};

export type AppTheme = typeof darkTheme;

interface ThemeContextValue {
  theme: AppTheme;
  themeMode: ThemeMode;
  isDark: boolean;
  isReady: boolean;
  onboardingComplete: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  completeOnboarding: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export const ThemeProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('dark');
  const [onboardingComplete, setOnboardingComplete] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [storedMode, storedOnboarding] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.mode),
          AsyncStorage.getItem(STORAGE_KEYS.onboarding),
        ]);

        if (storedMode === 'dark' || storedMode === 'light') {
          setThemeModeState(storedMode);
        }

        if (storedOnboarding === 'true') {
          setOnboardingComplete(true);
        }
      } catch (error) {
        console.warn('Theme storage unavailable, using session defaults:', error);
      } finally {
        setIsReady(true);
      }
    };

    void load();
  }, []);

  const setThemeMode = (mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(STORAGE_KEYS.mode, mode).catch((error) => {
      console.warn('Failed to persist theme mode:', error);
    });
  };

  const completeOnboarding = () => {
    setOnboardingComplete(true);
    AsyncStorage.setItem(STORAGE_KEYS.onboarding, 'true').catch((error) => {
      console.warn('Failed to persist onboarding state:', error);
    });
  };

  const value = useMemo(
    () => ({
      theme: themes[themeMode],
      themeMode,
      isDark: themeMode === 'dark',
      isReady,
      onboardingComplete,
      setThemeMode,
      completeOnboarding,
    }),
    [isReady, onboardingComplete, themeMode]
  );

  return React.createElement(ThemeContext.Provider, { value }, children);
};

export const useTheme = () => {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }

  return context;
};

export const theme = darkTheme;
