import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme, useTheme } from '../../src/theme/theme';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useUnreadNotificationCount } from '../../src/hooks/useUnreadNotificationCount';
import { useResponsiveLayout } from '../../src/hooks/useResponsiveLayout';
import { SideNavRail } from '../../src/components/navigation/SideNavRail';

const VENT_RED = '#ff2f3a';
const VENT_RED_ACTIVE = '#ff1f2f';

export default function TabLayout() {
  const { theme, isDark } = useTheme();
  const { user } = useAuth();
  const { unreadCount } = useUnreadNotificationCount(user?.id);
  const unreadBadge = unreadCount > 9 ? '9+' : unreadCount > 0 ? String(unreadCount) : undefined;
  const { useSideNavigation, sideRailWidth, isTablet } = useResponsiveLayout();

  return (
    <View style={styles.rootLayoutContainer}>
      {useSideNavigation && <SideNavRail width={sideRailWidth} />}
      <View style={styles.screenWrapper}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: theme.colors.accent,
            tabBarInactiveTintColor: theme.colors.textMuted,
            tabBarLabelStyle: {
              fontSize: isTablet ? 11 : 9,
              fontWeight: '700',
              marginTop: 1,
            },
            tabBarAllowFontScaling: false,
            tabBarLabelPosition: 'below-icon',
            tabBarIconStyle: {
              marginBottom: 0,
            },
            tabBarItemStyle: {
              flex: 1,
              paddingTop: isTablet ? 6 : 5,
              minWidth: 0,
              alignItems: 'center',
            },
            tabBarStyle: useSideNavigation
              ? { display: 'none' }
              : {
                  backgroundColor: Platform.OS === 'ios' ? 'rgba(10, 11, 18, 0.56)' : '#07080F',
                  borderTopColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.08)',
                  borderTopWidth: StyleSheet.hairlineWidth,
                  height: isTablet ? 78 : 72,
                  paddingBottom: isTablet ? 14 : 12,
                  paddingTop: 4,
                  paddingHorizontal: isTablet ? 40 : 0,
                  position: Platform.OS === 'ios' ? 'absolute' : 'relative',
                  elevation: 0,
                },
            tabBarBackground: () =>
              !useSideNavigation && Platform.OS === 'ios' ? (
                <View style={StyleSheet.absoluteFill}>
                  <BlurView intensity={85} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
                  <View
                    style={[
                      StyleSheet.absoluteFill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(12, 13, 22, 0.42)'
                          : 'rgba(255, 255, 255, 0.64)',
                      },
                    ]}
                  />
                </View>
              ) : null,
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Home',
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="map"
            options={{
              title: 'Map',
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? 'map' : 'map-outline'} size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="alerts"
            options={{
              title: 'Intel',
              tabBarBadge: unreadBadge,
              tabBarBadgeStyle: {
                backgroundColor: theme.colors.primary,
                color: theme.colors.background,
                fontSize: 10,
                fontWeight: '800',
              },
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? 'radio' : 'radio-outline'} size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="vent"
            options={{
              title: 'Vent',
              tabBarLabel: () => null,
              tabBarIcon: ({ focused }) => (
                <View style={[styles.ventTabButton, focused && styles.ventTabButtonFocused]}>
                  <Ionicons name={focused ? 'flame' : 'flame-outline'} size={23} color="#050505" />
                  <Text style={styles.ventTabText}>Vent</Text>
                </View>
              ),
            }}
          />
          <Tabs.Screen
            name="marketplace"
            options={{
              title: 'Market',
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? 'cart' : 'cart-outline'} size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="community"
            options={{
              title: 'Crew',
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? 'people' : 'people-outline'} size={size} color={color} />
              ),
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Profile',
              tabBarIcon: ({ color, size, focused }) => (
                <Ionicons name={focused ? 'person' : 'person-outline'} size={size} color={color} />
              ),
            }}
          />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rootLayoutContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  screenWrapper: {
    flex: 1,
  },
  ventTabButton: {
    width: 62,
    height: 54,
    marginTop: -18,
    borderTopLeftRadius: 31,
    borderTopRightRadius: 31,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VENT_RED,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: VENT_RED,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.32,
    shadowRadius: 8,
    elevation: 6,
  },
  ventTabButtonFocused: {
    backgroundColor: VENT_RED_ACTIVE,
  },
  ventTabText: {
    color: '#050505',
    fontSize: 10,
    fontWeight: '900',
    marginTop: -1,
  },
});
