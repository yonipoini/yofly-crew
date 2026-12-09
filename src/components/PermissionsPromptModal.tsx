import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme, useTheme } from '../theme/theme';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { NotificationService } from '../services/NotificationService';
import { AppSyncService } from '../services/AppSyncService';

const PROMPTED_KEY = 'yofly.permissions.prompted.v1';

export function PermissionsPromptModal() {
  const { theme } = useTheme();
  const { session } = useAuth();
  const { profile, mergeProfile } = useProfile();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [visible, setVisible] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const [locationGranted, setLocationGranted] = useState(false);
  const [locationBlocked, setLocationBlocked] = useState(false);
  const [notificationsGranted, setNotificationsGranted] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' || !session?.user?.id) {
      setVisible(false);
      return;
    }

    let active = true;

    const checkPermissions = async () => {
      try {
        const [alreadyPrompted, locPerm, notifPerm] = await Promise.all([
          AsyncStorage.getItem(PROMPTED_KEY),
          Location.getForegroundPermissionsAsync(),
          Notifications.getPermissionsAsync(),
        ]);

        if (!active) return;

        const hasLoc = locPerm.status === 'granted';
        const hasNotif = notifPerm.granted;

        setLocationGranted(hasLoc);
        setLocationBlocked(!hasLoc && !locPerm.canAskAgain);
        setNotificationsGranted(hasNotif);

        // Show once on first entry if either Location or Notifications is not granted yet
        if (!alreadyPrompted && (!hasLoc || !hasNotif)) {
          setVisible(true);
        }
      } catch (err) {
        console.warn('Initial permission check skipped:', err);
      }
    };

    const timer = setTimeout(() => {
      void checkPermissions();
    }, 650);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [session?.user?.id]);

  const handleDismiss = async () => {
    await AsyncStorage.setItem(PROMPTED_KEY, '1').catch(() => {});
    setVisible(false);
  };

  const handleEnableAll = async () => {
    setIsRequesting(true);
    try {
      // 1. Foreground Location
      const currentLoc = await Location.getForegroundPermissionsAsync();
      let locGranted = currentLoc.status === 'granted';
      if (!locGranted && currentLoc.canAskAgain) {
        const reqLoc = await Location.requestForegroundPermissionsAsync();
        locGranted = reqLoc.status === 'granted';
        setLocationBlocked(!locGranted && !reqLoc.canAskAgain);
      }
      setLocationGranted(locGranted);

      // 2. Push Notifications
      const currentNotif = await Notifications.getPermissionsAsync();
      let notifGranted = currentNotif.granted;
      if (!notifGranted && currentNotif.canAskAgain) {
        const reqNotif = await Notifications.requestPermissionsAsync();
        notifGranted = reqNotif.granted;
      }
      setNotificationsGranted(notifGranted);

      if (notifGranted && session?.user?.id) {
        const nextPreferences = {
          ...profile.preferences,
          opsPush: true,
          intelPush: true,
        };
        mergeProfile({ preferences: nextPreferences });
        void NotificationService.registerForOpsPush(session.user.id, {
          ...profile,
          preferences: nextPreferences,
        }).catch((err) => {
          console.warn('Push registration after prompt skipped:', err);
        });
      }

      if (locGranted) {
        AppSyncService.emit('profile');
      }

      await AsyncStorage.setItem(PROMPTED_KEY, '1').catch(() => {});

      // If iOS previously blocked location, offer one-tap jump to Settings
      if (!locGranted && !currentLoc.canAskAgain) {
        return;
      }

      setVisible(false);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleOpenSettings = async () => {
    await AsyncStorage.setItem(PROMPTED_KEY, '1').catch(() => {});
    setVisible(false);
    void Linking.openSettings();
  };

  if (!visible) {
    return null;
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => void handleDismiss()}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.badge}>
            <Ionicons name="airplane" size={22} color={theme.colors.background} />
          </View>

          <Text style={styles.title}>Enable Crew Essentials</Text>
          <Text style={styles.subtitle}>
            Turn on Location and Notifications so YoFly Crew detects your airport, loads live terminal maps, and alerts you to crew updates.
          </Text>

          <View style={styles.itemList}>
            <View style={styles.itemRow}>
              <View style={[styles.itemIcon, locationGranted && styles.itemIconDone]}>
                <Ionicons
                  name={locationGranted ? 'checkmark' : 'locate'}
                  size={18}
                  color={locationGranted ? theme.colors.background : theme.colors.primary}
                />
              </View>
              <View style={styles.itemCopy}>
                <Text style={styles.itemTitle}>Live Airport GPS</Text>
                <Text style={styles.itemDesc}>
                  Show your position on terminal maps, auto-detect your hub, and find nearby crew spots.
                </Text>
              </View>
            </View>

            <View style={styles.itemRow}>
              <View style={[styles.itemIcon, notificationsGranted && styles.itemIconDone]}>
                <Ionicons
                  name={notificationsGranted ? 'checkmark' : 'notifications'}
                  size={18}
                  color={notificationsGranted ? theme.colors.background : theme.colors.accent}
                />
              </View>
              <View style={styles.itemCopy}>
                <Text style={styles.itemTitle}>Crew Alerts & Messages</Text>
                <Text style={styles.itemDesc}>
                  Get real-time KCM/TSA updates, layover alerts, and marketplace replies.
                </Text>
              </View>
            </View>
          </View>

          {locationBlocked ? (
            <TouchableOpacity style={styles.primaryBtn} onPress={() => void handleOpenSettings()}>
              <Ionicons name="settings-outline" size={18} color={theme.colors.background} />
              <Text style={styles.primaryBtnText}>Open Device Settings</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.primaryBtn, isRequesting && styles.primaryBtnDisabled]}
              disabled={isRequesting}
              onPress={() => void handleEnableAll()}
            >
              {isRequesting ? (
                <ActivityIndicator size="small" color={theme.colors.background} />
              ) : (
                <>
                  <Ionicons name="shield-checkmark" size={18} color={theme.colors.background} />
                  <Text style={styles.primaryBtnText}>Allow Location & Alerts</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handleDismiss()}>
            <Text style={styles.secondaryBtnText}>Not Now</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(2, 6, 23, 0.78)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    card: {
      width: '100%',
      maxWidth: 380,
      borderRadius: 24,
      padding: 22,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
    },
    badge: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: theme.colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 14,
    },
    title: {
      color: theme.colors.text,
      fontSize: 21,
      fontWeight: '900',
      textAlign: 'center',
    },
    subtitle: {
      color: theme.colors.textMuted,
      fontSize: 13.5,
      lineHeight: 20,
      textAlign: 'center',
      marginTop: 8,
      marginBottom: 18,
    },
    itemList: {
      width: '100%',
      gap: 12,
      marginBottom: 20,
    },
    itemRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 12,
      borderRadius: 14,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    itemIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 1,
    },
    itemIconDone: {
      backgroundColor: theme.colors.success,
      borderColor: theme.colors.success,
    },
    itemCopy: {
      flex: 1,
      gap: 2,
    },
    itemTitle: {
      color: theme.colors.text,
      fontSize: 14,
      fontWeight: '800',
    },
    itemDesc: {
      color: theme.colors.textMuted,
      fontSize: 12.5,
      lineHeight: 17,
    },
    primaryBtn: {
      width: '100%',
      minHeight: 48,
      borderRadius: 14,
      backgroundColor: theme.colors.primary,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingHorizontal: 16,
    },
    primaryBtnDisabled: {
      opacity: 0.6,
    },
    primaryBtnText: {
      color: theme.colors.background,
      fontSize: 15,
      fontWeight: '900',
    },
    secondaryBtn: {
      marginTop: 10,
      paddingVertical: 8,
      paddingHorizontal: 16,
    },
    secondaryBtnText: {
      color: theme.colors.textMuted,
      fontSize: 13.5,
      fontWeight: '700',
    },
  });
