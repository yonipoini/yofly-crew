import React, { useMemo, useEffect, useRef, useState } from 'react';
import { Image, ImageSourcePropType, Platform, StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import { getProfileAvatarSource } from '../utils/profilePresentation';
import Mapbox from '@rnmapbox/maps';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme } from '../theme/theme';
import { CrewLocation, Coordinates, LocationType } from '../types/locations';
import { Alert } from '../types/alerts';
import { runtimeConfig } from '../config/runtime';
import { AirportTransitRoute, isUtilityNavigationSpot } from '../data/airportHubLayouts';
import { PublicCrewMember } from '../services/CrewPresenceService';

const getCrewInitials = (name?: string) => {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'YC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getCrewFirstName = (name?: string) => {
  const clean = (name || '').trim().replace(/^(capt\.?|captain|f\/?o\.?|first officer|purser|fa)\s+/i, '');
  return clean.split(/\s+/)[0] || 'Crew';
};

// Set Mapbox access token dynamically from validated environment config
const mapboxToken = runtimeConfig.mapboxAccessToken;
if (runtimeConfig.isMapboxTokenValid) {
  Mapbox.setAccessToken(mapboxToken);
}

// Stable module-level gesture config so Fabric never resets Mapbox GestureManager mid-pinch.
// pitchEnabled is disabled because Mapbox iOS PitchGestureHandler (2-finger pan < 45deg)
// intercepts horizontal pinch-to-zoom-out gestures; 3D/2D pitch is controlled via the 3D toggle pill.
// simultaneousRotateAndPinchZoomEnabled stays true so a natural 1-handed pinch arc never cancels zoom.
const MAPBOX_GESTURE_SETTINGS = {
  pinchZoomEnabled: true,
  pinchPanEnabled: true,
  pinchZoomDecelerationEnabled: true,
  doubleTapToZoomInEnabled: true,
  doubleTouchToZoomOutEnabled: true,
  quickZoomEnabled: true,
  panEnabled: true,
  pitchEnabled: false,
  rotateEnabled: true,
  simultaneousRotateAndPinchZoomEnabled: true,
};

const NON_POI_MAPBOX_CLASSES = new Set([
  'country',
  'state',
  'settlement',
  'settlement_subdivision',
  'city',
  'town',
  'village',
  'suburb',
  'neighbourhood',
  'neighborhood',
  'water',
  'ocean',
  'sea',
  'lake',
  'river',
  'landuse',
  'park',
  'grass',
  'wood',
  'forest',
  'motorway',
  'trunk',
  'primary',
  'secondary',
  'tertiary',
  'street',
  'street_limited',
  'service',
  'pedestrian',
  'path',
  'track',
  'runway',
  'taxiway',
  'apron',
  'aerodrome',
  'residential',
  'commercial',
  'industrial',
]);

const GENERIC_NON_POI_NAME_REGEX =
  /^(?:i-?\d+|us-?\d+|sr-?\d+|fl-?\d+|hwy\s+\d+|airport|terminal|concourse|building|corridor|hallway|walkway|floor|level\s*\d*|void|area|parking|united states|florida|orlando|fort lauderdale|miami|atlanta|new york|chicago|dallas|denver|los angeles|san francisco|seattle|phoenix|charlotte|boston|las vegas|houston|newark|detroit|minneapolis|philadelphia)$/i;

const ROAD_NAME_SUFFIX_REGEX =
  /\b(?:blvd|boulevard|pkwy|parkway|expy|expressway|hwy|highway|rd|road|ave|avenue|st|street|dr|drive|ln|lane|way|cir|circle|loop|turnpike|freeway|interstate)\b\.?$/i;

const getAlertIcon = (type: string): keyof typeof Ionicons.glyphMap => {
  switch (type) {
    case 'CATERING': return 'restaurant-outline';
    case 'CREW_ROOM': return 'wine-outline';
    case 'GATE_TERMINAL': return 'trail-sign-outline';
    case 'SCHEDULING': return 'people-outline';
    case 'GENERAL': return 'cart-outline';
    case 'MAINTENANCE': return 'water-outline';
    case 'SHUTTLE': return 'bus-outline';
    case 'HOTEL': return 'bed-outline';
    case 'SAFETY': return 'warning-outline';
    case 'TSA_KCM': return 'body-outline';
    case 'BAGGAGE': return 'bag-handle-outline';
    case 'WEATHER': return 'thunderstorm-outline';
    case 'PARKING': return 'car-outline';
    default: return 'alert-circle-outline';
  }
};

interface CrewMapboxViewProps {
  locations: CrewLocation[];
  alerts?: Alert[];
  theme: AppTheme;
  getMarkerIcon: (location: CrewLocation) => keyof typeof Ionicons.glyphMap;
  onSelectLocation: (location: CrewLocation | null) => void;
  isDark: boolean;
  selectedLocationId?: string | null;
  selectedLocationCoordinate?: Coordinates | null;
  userLocation: { latitude: number; longitude: number } | null;
  center: { latitude: number; longitude: number };
  focusCoordinates?: { latitude: number; longitude: number } | null;
  focusDelta?: { latitudeDelta: number; longitudeDelta: number } | null;
  focusRevision?: number;
  onMapPress?: (coordinate: Coordinates) => void;
  userProfile?: {
    fullName: string;
    avatarUri?: string;
    avatarSource?: ImageSourcePropType | null;
    roleLabel?: string;
    airline?: string;
    aircraft?: string;
  };
  onMePress?: () => void;
  onLocateMeRequest?: () => void;
  navigationRouteGeometry?: [number, number][] | null;
  transitRoutes?: AirportTransitRoute[];
  onTransitRoutePress?: (route: AirportTransitRoute) => void;
  selectedTerminalZone?: string;
  selectedFloorLevel?: string;
  tempAlertCoordinate?: Coordinates | null;
  onTempAlertCoordinateChange?: (coordinate: Coordinates) => void;
  onAlertPress?: (alert: Alert) => void;
  publicCrewMembers?: PublicCrewMember[];
  onPublicCrewPress?: (member: PublicCrewMember) => void;
  isPublicOnMap?: boolean;
  activeAirportCode: string;
}

export const CrewMapboxView = React.memo(function CrewMapboxView({
  locations,
  alerts = [],
  theme,
  getMarkerIcon,
  onSelectLocation,
  isDark,
  selectedLocationId,
  selectedLocationCoordinate,
  userLocation,
  center,
  focusCoordinates,
  focusDelta,
  focusRevision,
  onMapPress,
  userProfile,
  onMePress,
  onLocateMeRequest,
  navigationRouteGeometry,
  transitRoutes = [],
  onTransitRoutePress,
  selectedTerminalZone,
  selectedFloorLevel,
  tempAlertCoordinate = null,
  onTempAlertCoordinateChange,
  onAlertPress,
  publicCrewMembers = [],
  onPublicCrewPress,
  isPublicOnMap = false,
  activeAirportCode,
}: CrewMapboxViewProps) {
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const cameraRef = useRef<Mapbox.Camera>(null);
  const mapViewRef = useRef<Mapbox.MapView | null>(null);
  const currentZoomRef = useRef(16.3);
  const isFirstRender = useRef(true);
  const [is3DMode, setIs3DMode] = useState(true);
  const is3DModeRef = useRef(true);
  is3DModeRef.current = is3DMode;

  const initialCameraSettings = useMemo(
    () => ({
      zoomLevel: 16.3,
      pitch: 42,
      centerCoordinate: [center.longitude, center.latitude] as [number, number],
    }),
    // Only capture initial defaults once so Camera never resets during user pinch/pan
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // Memoized StyleImport config so Mapbox Standard does NOT re-compile basemap styles on every tap/render
  const basemapStyleConfig = useMemo(
    () => ({
      showIndoor: true as any,
      theme: isDark ? 'dark' : 'light',
      show3dObjects: true as any,
      showPointOfInterestLabels: true as any,
      showTransitLabels: true as any,
    }),
    [isDark]
  );

  const firstName = useMemo(() => {
    if (!userProfile?.fullName) return 'Me';
    let name = userProfile.fullName.trim();
    
    // Normalize case-insensitive prefixes (titles/honorifics)
    const prefixes = [
      /^capt\.?\s+/i,
      /^captain\s+/i,
      /^f\/?o\.?\s+/i,
      /^first officer\s+/i,
      /^co-pilot\s+/i,
      /^copilot\s+/i,
      /^purser\s+/i,
      /^fa\s+/i,
      /^flight attendant\s+/i,
    ];
    
    for (const prefix of prefixes) {
      if (prefix.test(name)) {
        name = name.replace(prefix, '');
        break;
      }
    }
    
    const parts = name.split(/\s+/);
    return parts[0] || 'Me';
  }, [userProfile]);

  // Move camera dynamically when user shifts focus (recenters, switches terminal/level, or selects from list)
  useEffect(() => {
    if (focusCoordinates && cameraRef.current) {
      const isFirst = isFirstRender.current;
      isFirstRender.current = false;

      const isNavigating = navigationRouteGeometry && navigationRouteGeometry.length > 0;
      const latDelta = focusDelta?.latitudeDelta ?? 0.016;
      const zoomLevel = isNavigating
        ? 19.2
        : latDelta <= 0.0045
          ? 17.8
          : latDelta <= 0.007
            ? 17.3
            : latDelta <= 0.013
              ? 16.7
              : 16.3;

      cameraRef.current.setCamera({
        centerCoordinate: [focusCoordinates.longitude, focusCoordinates.latitude],
        zoomLevel,
        pitch: is3DModeRef.current ? 42 : 0,
        animationDuration: isFirst ? 0 : 450,
      });
      currentZoomRef.current = zoomLevel;
    }
  }, [focusCoordinates, focusDelta, focusRevision, navigationRouteGeometry]);

  const handleToggle3D = () => {
    const next3D = !is3DMode;
    setIs3DMode(next3D);
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        pitch: next3D ? 42 : 0,
        animationDuration: 350,
      });
    }
  };

  const handleZoomIn = () => {
    if (cameraRef.current) {
      const nextZoom = Math.min(22, currentZoomRef.current + 1);
      cameraRef.current.setCamera({
        zoomLevel: nextZoom,
        animationDuration: 0, // Disabled transition animation for instant response
      });
      currentZoomRef.current = nextZoom;
    }
  };

  const handleZoomOut = () => {
    if (cameraRef.current) {
      const nextZoom = Math.max(1, currentZoomRef.current - 1);
      cameraRef.current.setCamera({
        zoomLevel: nextZoom,
        animationDuration: 0, // Disabled transition animation for instant response
      });
      currentZoomRef.current = nextZoom;
    }
  };

  const handleLocateMe = () => {
    if (userLocation && cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [userLocation.longitude, userLocation.latitude],
        zoomLevel: 16.5,
        animationDuration: 0, // Disabled transition animation for instant response
      });
      currentZoomRef.current = 16.5;
      return;
    }

    onLocateMeRequest?.();
  };

  const handleRecenter = () => {
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: [center.longitude, center.latitude],
        zoomLevel: 16.2,
        animationDuration: 0, // Disabled transition animation for instant response
      });
      currentZoomRef.current = 16.2;
    }
  };

  const lastMarkerSelectedTime = useRef(0);

  const activeSelectedCoordinate = useMemo(() => {
    if (selectedLocationCoordinate) return selectedLocationCoordinate;
    if (selectedLocationId) {
      const loc = locations.find((l) => l.id === selectedLocationId);
      if (loc) return loc.coordinate;
    }
    return null;
  }, [selectedLocationCoordinate, selectedLocationId, locations]);

  const routeGeoJSON = useMemo(() => {
    if (navigationRouteGeometry && navigationRouteGeometry.length > 0) {
      return {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: navigationRouteGeometry,
            },
          },
        ],
      } as any;
    }
    
    if (!userLocation || !activeSelectedCoordinate) return null;
    return {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'LineString',
            coordinates: [
              [userLocation.longitude, userLocation.latitude],
              [activeSelectedCoordinate.longitude, activeSelectedCoordinate.latitude],
            ],
          },
        },
      ],
    } as any;
  }, [userLocation, activeSelectedCoordinate, navigationRouteGeometry]);

  const getSpotDotColor = (loc: CrewLocation): string => {
    if (loc.id === selectedLocationId) return '#E066FF';
    if (isUtilityNavigationSpot(loc)) return '#94A3B8';
    if (loc.airportCoreKind === 'BAGGAGE') return '#FB923C';
    if (loc.airportCoreKind === 'SHUTTLE' || loc.airportCoreKind === 'GROUND') return '#38BDF8';
    if (loc.airportCoreKind === 'SECURITY') return '#FF6B6B';
    if (loc.type === LocationType.COFFEE) return '#F59E0B';
    if (loc.type === LocationType.RESTAURANT) return '#10B981';
    if (loc.type === LocationType.SHOPPING) return '#C084FC';
    if (loc.type === LocationType.LOUNGE || loc.isCrewFavorite) return '#FFD166';
    return '#72DDE1';
  };

  const getSpotSortPriority = (loc: CrewLocation): number => {
    if (loc.id === selectedLocationId) return 1;
    if (isUtilityNavigationSpot(loc)) return 9;
    if (loc.airportCoreKind === 'SHUTTLE' || loc.airportCoreKind === 'GROUND') return 2;
    if (loc.airportCoreKind === 'BAGGAGE' || loc.isCrewFavorite) return 3;
    if (loc.type === LocationType.COFFEE || loc.type === LocationType.RESTAURANT) return 4;
    if (loc.type === LocationType.SHOPPING) return 5;
    if (loc.airportCoreKind === 'SECURITY' || loc.type === LocationType.LOUNGE) return 6;
    return 7;
  };

  // GPU-accelerated GeoJSON for inter-terminal & Brightline transit routes
  const transitRoutesGeoJSON = useMemo(() => {
    if (!transitRoutes || transitRoutes.length === 0) return null;
    return {
      type: 'FeatureCollection' as const,
      features: transitRoutes.map((route) => ({
        type: 'Feature' as const,
        id: route.id,
        properties: {
          id: route.id,
          label: route.shortLabel,
          color: route.color,
          isRail: route.mode === 'RAIL' ? 1 : 0,
          isYoflyTransit: 1,
        },
        geometry: {
          type: 'LineString' as const,
          coordinates: route.coordinates,
        },
      })),
    } as any;
  }, [transitRoutes]);

  // GPU-accelerated GeoJSON layer for all floor-matched airport directory spots
  const floorSpotsGeoJSON = useMemo(() => {
    const validFeatures = locations
      .filter(
        (loc) =>
          loc.coordinate &&
          typeof loc.coordinate.latitude === 'number' &&
          typeof loc.coordinate.longitude === 'number' &&
          Number.isFinite(loc.coordinate.latitude) &&
          Number.isFinite(loc.coordinate.longitude)
      )
      .map((loc) => {
        const isUtil = isUtilityNavigationSpot(loc);
        return {
          type: 'Feature' as const,
          id: loc.id,
          properties: {
            id: loc.id,
            name: loc.shortLabel || loc.name,
            color: getSpotDotColor(loc),
            isSelected: loc.id === selectedLocationId ? 1 : 0,
            isUtility: isUtil ? 1 : 0,
            isYoflySpot: 1,
            isPrimarySpot:
              !isUtil &&
              (loc.airportCoreKind === 'SHUTTLE' ||
                loc.airportCoreKind === 'GROUND' ||
                loc.airportCoreKind === 'BAGGAGE' ||
                loc.type === LocationType.RESTAURANT ||
                loc.type === LocationType.COFFEE ||
                loc.type === LocationType.SHOPPING ||
                loc.type === LocationType.LOUNGE)
                ? 1
                : 0,
            sortKey: getSpotSortPriority(loc),
          },
          geometry: {
            type: 'Point' as const,
            coordinates: [loc.coordinate.longitude, loc.coordinate.latitude],
          },
        };
      });

    return {
      type: 'FeatureCollection' as const,
      features: validFeatures,
    } as any;
  }, [locations, selectedLocationId, selectedTerminalZone, selectedFloorLevel]);

  const handleSelectMarker = (loc: CrewLocation) => {
    lastMarkerSelectedTime.current = Date.now();
    onSelectLocation(loc);
  };

  const mapPoiCategoryToType = (category?: string, name?: string): LocationType => {
    const text = `${category || ''} ${name || ''}`.toLowerCase();
    if (text.includes('coffee') || text.includes('starbucks') || text.includes('dunkin') || text.includes('cafe') || text.includes('peet') || text.includes('barista')) {
      return LocationType.COFFEE;
    }
    if (text.includes('food') || text.includes('restaurant') || text.includes('dining') || text.includes('eats') || text.includes('grill') || text.includes('bistro') || text.includes('kitchen') || text.includes('pizza') || text.includes('burger') || text.includes('express')) {
      return LocationType.RESTAURANT;
    }
    if (text.includes('lounge') || text.includes('club') || text.includes('suite') || text.includes('rest area')) {
      return LocationType.LOUNGE;
    }
    if (
      text.includes('shop') ||
      text.includes('store') ||
      text.includes('gift') ||
      text.includes('retail') ||
      text.includes('boutique') ||
      text.includes('fashion') ||
      text.includes('clothing') ||
      text.includes('oakley') ||
      text.includes('brookstone') ||
      text.includes('swarovski') ||
      text.includes('socks') ||
      text.includes('candy') ||
      text.includes('bookstore') ||
      text.includes('news') ||
      text.includes('duty free') ||
      text.includes('duty-free') ||
      text.includes('market') ||
      text.includes('convenience')
    ) {
      return LocationType.SHOPPING;
    }
    return LocationType.SERVICE;
  };

  const matchLocationFloor = (loc: CrewLocation, floorLevel: string | undefined): boolean => {
    if (!floorLevel || floorLevel === 'ALL') return true;
    
    // Always show the currently selected location so focus highlight pin remains visible
    if (selectedLocationId === loc.id) return true;
    
    const locLevel = (loc.level || '').toLowerCase();
    const locName = (loc.name || '').toLowerCase();
    const level = floorLevel.toUpperCase();
    
    if (level === '1') {
      return locLevel.includes('1') || locLevel.includes('ground') || locLevel.includes('curb') || locLevel.includes('transport') || locLevel.includes('level 1');
    }
    if (level === '2') {
      return locLevel.includes('2') || locLevel.includes('arrival') || locLevel.includes('baggage') || locLevel.includes('level 2');
    }
    if (level === '3') {
      return locLevel.includes('3') || locLevel.includes('depart') || locLevel.includes('ticket') || locLevel.includes('lobby') || locLevel.includes('food court') || locLevel.includes('level 3');
    }
    if (level === '4') {
      return locLevel.includes('4') || locLevel.includes('parking') || locLevel.includes('level 4') || locName.includes('hyatt') || locName.includes("mccoy");
    }
    if (level === 'TUNNEL' || level === 'B') {
      return locLevel.includes('tunnel') || locLevel.includes('b') || locLevel.includes('basement') || locLevel.includes('level b');
    }
    if (level === 'TRAIN_PLATFORM') {
      return locLevel.includes('platform') || locLevel.includes('train') || locLevel.includes('level 2') || locLevel.includes('2');
    }
    if (level === 'AS_GATES') {
      return locLevel.includes('gate') || locLevel.includes('post-security') || locLevel.includes('concourse');
    }
    
    return locLevel.includes(floorLevel.toLowerCase());
  };

  const matchFeatureFloor = (f: any, floorLevel: string | undefined): boolean => {
    if (!floorLevel || floorLevel === 'ALL') return true;
    
    const properties = f.properties || {};
    
    // Extract any potential floor level properties from Mapbox feature properties
    const featLevel = properties.level !== undefined ? String(properties.level) :
                      properties.floor !== undefined ? String(properties.floor) :
                      properties.floor_level !== undefined ? String(properties.floor_level) :
                      properties.level_id !== undefined ? String(properties.level_id) :
                      properties.level_name !== undefined ? String(properties.level_name) :
                      properties.level_index !== undefined ? String(properties.level_index) :
                      properties.floor_index !== undefined ? String(properties.floor_index) :
                      properties.level_number !== undefined ? String(properties.level_number) : '';
                      
    if (!featLevel) {
      // If the feature has no floor/level properties, check if layerId indicates it is level-specific
      const layerId = (f.layer?.id || properties.layer || '').toLowerCase();
      if (layerId.includes('level')) {
        const match = layerId.match(/level[-_\s]?(\d)/);
        if (match && match[1]) {
          return match[1] === floorLevel;
        }
      }
      return true;
    }
    
    const featLevelLower = featLevel.toLowerCase().trim();
    const selectedLower = floorLevel.toLowerCase().trim();
    
    if (featLevelLower === selectedLower) return true;
    
    // Numerical extraction matching (e.g. "level 3" matches "3")
    const numMatch = featLevelLower.match(/\d+/);
    const selectedNumMatch = selectedLower.match(/\d+/);
    if (numMatch && selectedNumMatch && numMatch[0] === selectedNumMatch[0]) {
      return true;
    }
    
    if (selectedLower === '1') {
      return featLevelLower.includes('1') || featLevelLower.includes('ground') || featLevelLower.includes('curb') || featLevelLower.includes('transport');
    }
    if (selectedLower === '2') {
      return featLevelLower.includes('2') || featLevelLower.includes('arrival') || featLevelLower.includes('baggage');
    }
    if (selectedLower === '3') {
      return featLevelLower.includes('3') || featLevelLower.includes('depart') || featLevelLower.includes('ticket') || featLevelLower.includes('lobby') || featLevelLower.includes('food');
    }
    if (selectedLower === '4') {
      return featLevelLower.includes('4') || featLevelLower.includes('parking');
    }
    if (selectedLower === 'tunnel' || selectedLower === 'b') {
      return featLevelLower.includes('tunnel') || featLevelLower.includes('b') || featLevelLower.includes('basement');
    }
    if (selectedLower === 'train_platform') {
      return featLevelLower.includes('platform') || featLevelLower.includes('train') || featLevelLower === '2';
    }
    if (selectedLower === 'as_gates') {
      return featLevelLower.includes('gate') || featLevelLower.includes('post-security') || featLevelLower.includes('concourse');
    }
    
    return featLevelLower.includes(selectedLower) || selectedLower.includes(featLevelLower);
  };

  const handleMapPress = async (event: any) => {
    const now = Date.now();
    if (now - lastMarkerSelectedTime.current < 160) {
      return;
    }

    const tapLng = event?.geometry?.coordinates?.[0];
    const tapLat = event?.geometry?.coordinates?.[1];
    const x = event?.properties?.screenPointX ?? event?.properties?.x;
    const y = event?.properties?.screenPointY ?? event?.properties?.y;

    // 0. If positioning a Crew Intel alert pin, pass every map tap straight through immediately
    if (tempAlertCoordinate && typeof tapLng === 'number' && typeof tapLat === 'number' && onMapPress) {
      onMapPress({ latitude: tapLat, longitude: tapLng });
      return;
    }

    const hasGeoTap = typeof tapLng === 'number' && typeof tapLat === 'number';
    const cosLat = hasGeoTap ? Math.cos((tapLat * Math.PI) / 180) : 1;
    const metersFromTap = (lat: number, lng: number) =>
      hasGeoTap
        ? Math.hypot((lat - tapLat) * 111111, (lng - tapLng) * 111111 * cosLat)
        : 0;

    // 1. Unified pixel-exact hit test (2 tiny parallel GPU queries, ~3ms total)
    //    No ShapeSource onPress swallows taps on wide labels or transit lines!
    if (mapViewRef.current && typeof x === 'number' && typeof y === 'number') {
      try {
        const dotRect: [number, number, number, number] = [y - 18, x - 18, y + 18, x + 18];
        const detailRect: [number, number, number, number] = [y - 13, x - 13, y + 13, x + 13];

        const [dotResult, allResult] = await Promise.all([
          mapViewRef.current
            .queryRenderedFeaturesInRect(dotRect, undefined, ['airportFloorSpotsCircles'])
            .catch(() => undefined),
          mapViewRef.current
            .queryRenderedFeaturesInRect(detailRect, undefined, undefined)
            .catch(() => undefined),
        ]);

        // Priority 1: Direct tap on one of our exact circular dots — ALWAYS pick the TRUE closest dot!
        const dotFeatures = dotResult?.features;
        if (Array.isArray(dotFeatures) && dotFeatures.length > 0) {
          let bestDot: any = null;
          let bestDist = Infinity;
          for (let i = 0; i < dotFeatures.length; i += 1) {
            const f: any = dotFeatures[i];
            const coords = f?.geometry?.coordinates;
            const d =
              Array.isArray(coords) && coords.length >= 2
                ? metersFromTap(coords[1], coords[0])
                : 0;
            if (d < bestDist) {
              bestDist = d;
              bestDot = f;
            }
          }
          const spotId = bestDot?.properties?.id || bestDot?.id;
          if (spotId) {
            const matched = locations.find((loc) => loc.id === spotId);
            if (matched) {
              lastMarkerSelectedTime.current = Date.now();
              onSelectLocation(matched);
              return;
            }
          }
        }

        const renderedFeatures = Array.isArray(allResult?.features) ? allResult.features : [];

        // Priority 2: Mapbox's own natural built-in POI markers & indoor shop/gate labels directly under the finger
        if (renderedFeatures.length > 0) {
          const naturalCandidates = renderedFeatures
            .filter((f: any) => {
              const props = f?.properties || {};
              // Exclude our own YoFly layers (RNMBX strips f.layer on iOS toJSON, so use our stamped flags)
              if (props.isYoflySpot === 1 || props.isYoflyTransit === 1) return false;
              const layerId = String(f.layer?.id || props.layer || '');
              if (
                layerId.startsWith('airportFloorSpots') ||
                layerId.startsWith('airportTransitRoutes') ||
                layerId === 'routeLine'
              ) {
                return false;
              }

              const geomType = f?.geometry?.type;
              if (geomType === 'LineString' || geomType === 'MultiLineString') return false;

              const rawName = String(props.name || props.name_en || props.ref || '').trim();
              if (rawName.length < 2) return false;
              if (
                GENERIC_NON_POI_NAME_REGEX.test(rawName) ||
                rawName.toUpperCase() === activeAirportCode.toUpperCase() ||
                rawName.toLowerCase().includes('international airport')
              ) {
                return false;
              }

              const cls = String(props.class || props.type || '').toLowerCase();
              if (NON_POI_MAPBOX_CLASSES.has(cls)) return false;

              const hasPoiMeta = Boolean(
                props.maki ||
                  props.category ||
                  props.category_en ||
                  props.brand ||
                  props.group ||
                  props.poi_category
              );
              if (ROAD_NAME_SUFFIX_REGEX.test(rawName) && !hasPoiMeta) return false;

              if (geomType === 'Polygon' || geomType === 'MultiPolygon') {
                const isIndoorPoi =
                  hasPoiMeta ||
                  props.floor_id !== undefined ||
                  props.indoor !== undefined ||
                  props.level !== undefined ||
                  /shop|food|cafe|restaurant|bar|gate|lounge|amenity|retail|unit|room|store/i.test(cls);
                if (!isIndoorPoi) return false;
              } else if (geomType !== 'Point') {
                return false;
              }

              return matchFeatureFloor(f, selectedFloorLevel);
            })
            .map((f: any) => {
              let featLng = tapLng;
              let featLat = tapLat;
              let dist = 2.5; // Indoor polygon containing tap point
              if (
                f.geometry?.type === 'Point' &&
                Array.isArray(f.geometry?.coordinates) &&
                f.geometry.coordinates.length >= 2
              ) {
                featLng = f.geometry.coordinates[0];
                featLat = f.geometry.coordinates[1];
                dist = metersFromTap(featLat, featLng);
              }
              return { feature: f, distance: dist, lat: featLat, lng: featLng };
            })
            .sort((a, b) => a.distance - b.distance);

          if (naturalCandidates.length > 0) {
            const best = naturalCandidates[0];
            const props = best.feature.properties || {};
            const name = String(props.name || props.name_en || props.ref || '').trim();
            const category = String(
              props.category_en || props.category || props.class || props.maki || props.type || 'Airport Spot'
            );
            const poiLat = best.lat;
            const poiLng = best.lng;

            if (name) {
              // Enrich with our directory entry ONLY when the name genuinely matches nearby (<= 120m)
              const nameLower = name.toLowerCase();
              const exactNameMatch = locations.find((loc) => {
                const locNameLower = loc.name.toLowerCase();
                const nameMatches =
                  locNameLower === nameLower ||
                  (nameLower.length >= 4 && locNameLower.includes(nameLower)) ||
                  (locNameLower.length >= 4 && nameLower.includes(locNameLower));
                if (!nameMatches || !loc.coordinate) return false;
                return metersFromTap(loc.coordinate.latitude, loc.coordinate.longitude) <= 120;
              });

              lastMarkerSelectedTime.current = Date.now();
              if (exactNameMatch) {
                onSelectLocation(exactNameMatch);
                return;
              }

              // Open our full Liquid Glass Place Card (Order / Walk / Maps Info / Notes / Save) for this natural Mapbox POI!
              const poiLocation: CrewLocation = {
                id: `mapbox-poi-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${poiLat.toFixed(5)}-${poiLng.toFixed(5)}`,
                airportCode: activeAirportCode,
                name,
                address: `${activeAirportCode} · ${category.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
                coordinate: { latitude: poiLat, longitude: poiLng },
                type: mapPoiCategoryToType(category, name),
                airportCore: false,
                source: 'places',
                rating: 0,
                reviewCount: 0,
                isCrewFavorite: false,
                level: selectedFloorLevel !== 'ALL' ? selectedFloorLevel : undefined,
              };
              onSelectLocation(poiLocation);
              return;
            }
          }

          // Priority 3: Direct tap on the letters of one of our own labels (capped <= 28m so wide labels never misfire)
          const labelHits = renderedFeatures.filter((f: any) => f?.properties?.isYoflySpot === 1);
          if (labelHits.length > 0) {
            let bestLabel: any = null;
            let bestDist = Infinity;
            for (let i = 0; i < labelHits.length; i += 1) {
              const f: any = labelHits[i];
              const coords = f?.geometry?.coordinates;
              const d =
                Array.isArray(coords) && coords.length >= 2
                  ? metersFromTap(coords[1], coords[0])
                  : Infinity;
              if (d < bestDist) {
                bestDist = d;
                bestLabel = f;
              }
            }
            const spotId = bestLabel?.properties?.id || bestLabel?.id;
            if (spotId && bestDist <= 28) {
              const matched = locations.find((loc) => loc.id === spotId);
              if (matched) {
                lastMarkerSelectedTime.current = Date.now();
                onSelectLocation(matched);
                return;
              }
            }
          }

          // Priority 4: Direct tap on one of our glowing transit routes (only when no spot/POI was hit)
          const transitHit = renderedFeatures.find((f: any) => f?.properties?.isYoflyTransit === 1);
          if (transitHit) {
            const routeId = transitHit?.properties?.id || transitHit?.id;
            const matchedRoute = transitRoutes.find((r) => r.id === routeId);
            if (matchedRoute) {
              lastMarkerSelectedTime.current = Date.now();
              onTransitRoutePress?.(matchedRoute);
              return;
            }
          }
        }
      } catch {
        // Ignore transient query errors while map is animating
      }
    }

    // 2. Razor-tight coordinate match (<= 9-12m) ONLY for tapping directly on an encapsulated Mapbox icon
    //    whose restaurant/shop matches our directory spot right at that exact point (never steals random neighbors!)
    if (hasGeoTap) {
      const zoom = currentZoomRef.current || 16;
      const tightRadiusMeters = zoom >= 17.2 ? 8 : zoom >= 16 ? 10 : 13;

      let closestLoc: CrewLocation | null = null;
      let minDistance = Infinity;

      for (let i = 0; i < locations.length; i += 1) {
        const loc = locations[i];
        if (!loc.coordinate) continue;
        const dist = metersFromTap(loc.coordinate.latitude, loc.coordinate.longitude);
        if (dist < minDistance) {
          minDistance = dist;
          closestLoc = loc;
        }
      }

      if (closestLoc && minDistance <= tightRadiusMeters) {
        lastMarkerSelectedTime.current = Date.now();
        onSelectLocation(closestLoc);
        return;
      }
    }

    // 3. Empty map space tap: dismiss any open card cleanly
    if (selectedLocationId) {
      onSelectLocation(null);
      return;
    }

    if (hasGeoTap && onMapPress) {
      onMapPress({ latitude: tapLat, longitude: tapLng });
    }
  };

  const handleMapLongPress = (event: any) => {
    if (!onMapPress) return;
    let latitude = null;
    let longitude = null;
    if (event?.geometry?.coordinates) {
      [longitude, latitude] = event.geometry.coordinates;
    } else if (event?.nativeEvent?.coordinate) {
      latitude = event.nativeEvent.coordinate.latitude;
      longitude = event.nativeEvent.coordinate.longitude;
    }
    if (latitude !== null && longitude !== null) {
      onMapPress({ latitude, longitude });
    }
  };

  return (
    <View style={styles.container}>
      <Mapbox.MapView
        ref={mapViewRef}
        style={StyleSheet.absoluteFillObject}
        styleURL="mapbox://styles/mapbox/standard"
        logoEnabled={false}
        attributionEnabled={false}
        scaleBarEnabled={false}
        compassEnabled={false}
        zoomEnabled={true}
        scrollEnabled={true}
        rotateEnabled={true}
        pitchEnabled={false}
        gestureSettings={MAPBOX_GESTURE_SETTINGS}
        onPress={handleMapPress}
        onLongPress={handleMapLongPress}
        onMapIdle={(state) => {
          if (state && state.properties && typeof state.properties.zoom === 'number') {
            currentZoomRef.current = state.properties.zoom;
          }
        }}
      >
        <Mapbox.Camera
          ref={cameraRef}
          minZoomLevel={2}
          maxZoomLevel={21}
          defaultSettings={initialCameraSettings}
        />

        {/* Enable Mapbox Standard Style Indoor Airport Map Tileset */}
        <Mapbox.StyleImport
          id="basemap"
          existing={true}
          config={basemapStyleConfig}
        />

        {/* User Location Mini Avatar / Dot via MarkerView */}
        {userLocation && (
          <Mapbox.MarkerView
            id="user-location-marker"
            coordinate={[userLocation.longitude, userLocation.latitude]}
          >
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                lastMarkerSelectedTime.current = Date.now();
                onMePress?.();
              }}
              style={styles.mapboxMeMarkerWrap}
            >
              <View style={styles.meAvatarStage}>
                <View
                  style={[
                    styles.meMarkerPulseHalo,
                    isPublicOnMap && { backgroundColor: 'rgba(217, 107, 232, 0.30)' },
                  ]}
                />
                <View
                  style={[
                    styles.meAvatarRing,
                    {
                      backgroundColor: isPublicOnMap ? '#D96BE8' : '#38BDF8',
                      shadowColor: isPublicOnMap ? '#D96BE8' : '#38BDF8',
                    },
                  ]}
                >
                  {(() => {
                    const meAvatarSource =
                      userProfile?.avatarSource ||
                      getProfileAvatarSource({
                        fullName: userProfile?.fullName || '',
                        avatarUri: userProfile?.avatarUri,
                      });
                    return meAvatarSource ? (
                      <Image
                        source={meAvatarSource}
                        style={styles.meMiniAvatar}
                      />
                    ) : (
                      <View style={styles.meAvatarFallback}>
                        <Text style={styles.meAvatarInitials}>
                          {getCrewInitials(userProfile?.fullName || firstName || 'Me')}
                        </Text>
                      </View>
                    );
                  })()}
                  <View
                    style={[
                      styles.meStatusPip,
                      { backgroundColor: isPublicOnMap ? '#D96BE8' : '#0F172A' },
                    ]}
                  >
                    <Ionicons
                      name={isPublicOnMap ? 'radio' : 'lock-closed'}
                      size={7}
                      color={isPublicOnMap ? '#FFFFFF' : '#38BDF8'}
                    />
                  </View>
                </View>
              </View>
              <View
                style={[
                  styles.meMarkerLabel,
                  isPublicOnMap
                    ? { borderColor: 'rgba(217, 107, 232, 0.55)' }
                    : { borderColor: 'rgba(56, 189, 248, 0.45)' },
                ]}
              >
                <Text style={styles.meMarkerLabelText} numberOfLines={1}>
                  {firstName || 'Me'}
                </Text>
                <Text
                  style={[
                    styles.meMarkerLabelSubtext,
                    isPublicOnMap && { color: '#D96BE8' },
                  ]}
                  numberOfLines={1}
                >
                  {isPublicOnMap ? '● Public Mode' : '🔒 Private Mode'}
                </Text>
              </View>
            </TouchableOpacity>
          </Mapbox.MarkerView>
        )}

        {/* Opt-In Public Crew Members (Mini Avatars for Mingle) */}
        {publicCrewMembers
          .filter(
            (member) =>
              typeof member.latitude === 'number' &&
              typeof member.longitude === 'number' &&
              Number.isFinite(member.latitude) &&
              Number.isFinite(member.longitude)
          )
          .map((member) => (
            <Mapbox.MarkerView
              key={`crew-member-${member.userId}`}
              id={`crew-member-${member.userId}`}
              coordinate={[member.longitude, member.latitude]}
            >
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  lastMarkerSelectedTime.current = Date.now();
                  onPublicCrewPress?.(member);
                }}
                style={styles.publicCrewWrap}
              >
                <View style={styles.publicCrewAvatarRing}>
                  {(() => {
                    const memberAvatarSource = getProfileAvatarSource({
                      fullName: member.fullName,
                      avatarUri: member.avatarUri,
                    });
                    return memberAvatarSource ? (
                      <Image source={memberAvatarSource} style={styles.publicCrewAvatarImg} />
                    ) : (
                      <View style={styles.publicCrewAvatarFallback}>
                        <Text style={styles.publicCrewAvatarInitials}>
                          {getCrewInitials(member.fullName)}
                        </Text>
                      </View>
                    );
                  })()}
                  <View style={styles.publicCrewOnlinePip} />
                </View>
                <View style={styles.publicCrewTag}>
                  <Text style={styles.publicCrewTagName} numberOfLines={1}>
                    {getCrewFirstName(member.fullName)}
                  </Text>
                </View>
              </TouchableOpacity>
            </Mapbox.MarkerView>
          ))}

        {/* Route directions path */}
        {routeGeoJSON && (
          <Mapbox.ShapeSource id="routeSource" shape={routeGeoJSON}>
            <Mapbox.LineLayer
              id="routeLine"
              slot="top"
              style={{
                lineColor: theme.colors.accent,
                lineWidth: 3.5,
                lineDasharray: [2, 2],
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </Mapbox.ShapeSource>
        )}

        {/* Glowing 3D Inter-Terminal & Rail Transit Corridors (Brightline, APM, Shuttles, AirTrain) */}
        {transitRoutesGeoJSON && (
          <Mapbox.ShapeSource
            id="airportTransitRoutesSource"
            shape={transitRoutesGeoJSON}
          >
            <Mapbox.LineLayer
              id="airportTransitRoutesGlow"
              slot="top"
              style={{
                lineColor: ['get', 'color'],
                lineWidth: 9,
                lineOpacity: 0.25,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Mapbox.LineLayer
              id="airportTransitRoutesCore"
              slot="top"
              style={{
                lineColor: ['get', 'color'],
                lineWidth: 3.6,
                lineDasharray: [2.2, 1.4],
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Mapbox.SymbolLayer
              id="airportTransitRoutesLabels"
              slot="top"
              minZoomLevel={12.5}
              style={{
                symbolPlacement: 'line-center',
                textField: ['get', 'label'],
                textSize: 11,
                textFont: ['DIN Pro Bold', 'Arial Unicode MS Bold'],
                textColor: '#FFFFFF',
                textHaloColor: 'rgba(6, 7, 11, 0.96)',
                textHaloWidth: 1.8,
                textAllowOverlap: true,
              }}
            />
          </Mapbox.ShapeSource>
        )}

        {/* GPU-Accelerated Floor-Filtered Airport Directory Spots & Labels (slot="top" renders above 3D buildings) */}
        <Mapbox.ShapeSource
          id="airportFloorSpotsSource"
          shape={floorSpotsGeoJSON}
        >
          <Mapbox.CircleLayer
            id="airportFloorSpotsSelectedHalo"
            slot="top"
            filter={['==', ['get', 'isSelected'], 1]}
            style={{
              circleColor: '#E066FF',
              circleRadius: 18,
              circleOpacity: 0.28,
              circleStrokeWidth: 1.5,
              circleStrokeColor: '#E066FF',
              circleStrokeOpacity: 0.7,
            }}
          />
          <Mapbox.CircleLayer
            id="airportFloorSpotsCircles"
            slot="top"
            style={{
              circleColor: ['get', 'color'],
              circleRadius: [
                'case',
                ['==', ['get', 'isSelected'], 1],
                9.5,
                ['==', ['get', 'isUtility'], 1],
                4.8,
                ['==', ['get', 'isPrimarySpot'], 1],
                7,
                5.8,
              ],
              circleStrokeWidth: [
                'case',
                ['==', ['get', 'isUtility'], 1],
                1.2,
                1.8,
              ],
              circleStrokeColor: '#FFFFFF',
              circleOpacity: [
                'case',
                ['==', ['get', 'isUtility'], 1],
                0.85,
                0.98,
              ],
            }}
          />
          <Mapbox.SymbolLayer
            id="airportFloorSpotsLabels"
            slot="top"
            minZoomLevel={13.2}
            style={{
              textField: ['get', 'name'],
              symbolSortKey: ['get', 'sortKey'],
              textSize: [
                'case',
                ['==', ['get', 'isUtility'], 1],
                9.5,
                11,
              ],
              textFont: ['DIN Pro Bold', 'Arial Unicode MS Bold'],
              textOffset: [0, 1.3],
              textAnchor: 'top',
              textMaxWidth: 10,
              textColor: isDark ? '#FFFFFF' : '#0F172A',
              textHaloColor: isDark ? 'rgba(6, 7, 11, 0.95)' : 'rgba(255, 255, 255, 0.95)',
              textHaloWidth: 1.6,
              textAllowOverlap: false,
              textPadding: 1,
            }}
          />
        </Mapbox.ShapeSource>

        {/* Crew Alerts Markers */}
        {(alerts || [])
          .filter((a) => typeof a.latitude === 'number' && typeof a.longitude === 'number')
          .map((alert) => (
            <Mapbox.MarkerView
              key={alert.id}
              id={alert.id}
              coordinate={[alert.longitude!, alert.latitude!]}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  lastMarkerSelectedTime.current = Date.now();
                  onAlertPress?.(alert);
                }}
                style={styles.alertMarkerWrap}
              >
                <View style={[
                  styles.alertMarkerGlow,
                  alert.isPrivate && { backgroundColor: 'rgba(0, 229, 255, 0.35)' }
                ]} />
                <View style={[
                  styles.alertMarkerCore,
                  alert.isPrivate && { backgroundColor: '#00E5FF', shadowColor: '#00E5FF' }
                ]}>
                  <Ionicons name={alert.isPrivate ? "lock-closed" : getAlertIcon(alert.type)} size={alert.isPrivate ? 10 : 12} color="#FFFFFF" />
                </View>
              </TouchableOpacity>
            </Mapbox.MarkerView>
          ))}

        {tempAlertCoordinate && (
          <Mapbox.MarkerView
            key="temp-alert"
            id="temp-alert"
            coordinate={[tempAlertCoordinate.longitude, tempAlertCoordinate.latitude]}
          >
            <View style={styles.tempAlertMarkerWrap}>
              <View style={styles.tempAlertMarkerGlow} />
              <View style={styles.tempAlertMarkerCore}>
                <Ionicons name="radio-outline" size={12} color="#FFFFFF" />
              </View>
            </View>
          </Mapbox.MarkerView>
        )}

        {/* Custom User-Created Crew Markers Only (Selected spots use pure-GPU halo above so zero UIViews block pinch gestures) */}
        {locations.filter((loc) => {
          if (loc.source !== 'crew') return false;
          return matchLocationFloor(loc, selectedFloorLevel);
        }).map((loc) => {
          const isSelected = selectedLocationId === loc.id;
          let pinColor = '#00F5D4'; // default teal
          if (isSelected) {
            pinColor = '#E066FF'; // selected purple
          } else if (loc.isCrewFavorite) {
            pinColor = '#FFD166'; // favorite yellow
          } else if (loc.airportCoreKind === 'SECURITY') {
            pinColor = '#FF6B6B'; // security red/orange
          }

          return (
            <Mapbox.MarkerView
              key={loc.id}
              id={loc.id}
              coordinate={[loc.coordinate.longitude, loc.coordinate.latitude]}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => handleSelectMarker(loc)}
              >
                <View style={[styles.markerWrap, isSelected && styles.markerSelected]}>
                  <View style={[styles.markerContainer, { backgroundColor: pinColor }]}>
                    <Ionicons
                      name={getMarkerIcon(loc)}
                      size={14}
                      color={loc.isCrewFavorite ? theme.colors.background : '#FFFFFF'}
                    />
                  </View>
                </View>
              </TouchableOpacity>
            </Mapbox.MarkerView>
          );
        })}
      </Mapbox.MapView>

      {/* Floating Liquid Glass Zoom & 3D Controls */}
      <View style={styles.zoomControls}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={65} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
        ) : null}
        <TouchableOpacity style={styles.zoomButton} onPress={handleZoomIn}>
          <Ionicons name="add" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity style={styles.zoomButton} onPress={handleZoomOut}>
          <Ionicons name="remove" size={20} color={theme.colors.text} />
        </TouchableOpacity>
        <View style={styles.zoomDivider} />
        <TouchableOpacity style={styles.zoomButton} onPress={handleToggle3D}>
          <Text style={[styles.mode3DText, is3DMode && { color: theme.colors.accent }]}>
            {is3DMode ? '3D' : '2D'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Floating Liquid Glass Camera Action Controls */}
      <View style={styles.actionControls} pointerEvents="box-none">
        <TouchableOpacity style={styles.actionButton} onPress={handleLocateMe} activeOpacity={0.82}>
          {Platform.OS === 'ios' ? (
            <BlurView intensity={58} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
          ) : null}
          <Ionicons name="navigate" size={14} color={theme.colors.accent} />
          <Text style={styles.actionButtonText}>Me</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionButton, styles.actionButtonSecondary]} onPress={handleRecenter} activeOpacity={0.82}>
          {Platform.OS === 'ios' ? (
            <BlurView intensity={58} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
          ) : null}
          <Ionicons name="airplane-outline" size={14} color={theme.colors.primary} />
          <Text style={styles.actionButtonText}>{activeAirportCode}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const createStyles = (theme: AppTheme, isDark: boolean) =>
  StyleSheet.create({
    container: {
      flex: 1,
    },
    markerWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 36,
      height: 36,
    },
    markerSelected: {
      transform: [{ scale: 1.25 }],
    },
    markerContainer: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 1.5,
      borderColor: theme.colors.surface,
      elevation: 5,
      shadowColor: theme.colors.overlay,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.18,
      shadowRadius: 4,
      alignItems: 'center',
      justifyContent: 'center',
    },
    alertMarkerWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 36,
      height: 36,
    },
    alertMarkerGlow: {
      position: 'absolute',
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: 'rgba(255, 107, 107, 0.25)',
    },
    alertMarkerCore: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: '#FF6B6B',
      borderWidth: 1.5,
      borderColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 3,
      elevation: 4,
    },
    tempAlertMarkerWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      width: 36,
      height: 36,
    },
    tempAlertMarkerGlow: {
      position: 'absolute',
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: 'rgba(255, 152, 0, 0.3)',
    },
    tempAlertMarkerCore: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: '#FF9800',
      borderWidth: 1.5,
      borderColor: '#FFFFFF',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.2,
      shadowRadius: 3,
      elevation: 4,
    },
    mapboxMeMarkerWrap: {
      width: 112,
      alignItems: 'center',
      justifyContent: 'center',
    },
    meAvatarStage: {
      width: 50,
      height: 50,
      alignItems: 'center',
      justifyContent: 'center',
    },
    meMarkerPulseHalo: {
      position: 'absolute',
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: 'rgba(56, 189, 248, 0.24)',
    },
    meAvatarRing: {
      width: 40,
      height: 40,
      borderRadius: 20,
      padding: 2.5,
      alignItems: 'center',
      justifyContent: 'center',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.45,
      shadowRadius: 6,
      elevation: 7,
    },
    meMiniAvatar: {
      width: 35,
      height: 35,
      borderRadius: 17.5,
      backgroundColor: '#0B1220',
    },
    meAvatarFallback: {
      width: 35,
      height: 35,
      borderRadius: 17.5,
      backgroundColor: '#1E293B',
      alignItems: 'center',
      justifyContent: 'center',
    },
    meAvatarInitials: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '900',
    },
    meStatusPip: {
      position: 'absolute',
      right: -2,
      bottom: -2,
      width: 15,
      height: 15,
      borderRadius: 7.5,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2,
      borderColor: '#06070B',
    },
    meMarkerBlueDot: {
      width: 18,
      height: 18,
      borderRadius: 9,
      backgroundColor: '#007AFF',
      borderWidth: 2,
      borderColor: '#FFFFFF',
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1.5 },
      shadowOpacity: 0.3,
      shadowRadius: 2,
      elevation: 4,
    },
    publicCrewWrap: {
      width: 88,
      alignItems: 'center',
      justifyContent: 'center',
    },
    publicCrewAvatarRing: {
      width: 40,
      height: 40,
      borderRadius: 20,
      padding: 2.5,
      backgroundColor: '#D96BE8',
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#D96BE8',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.45,
      shadowRadius: 6,
      elevation: 7,
    },
    publicCrewAvatarImg: {
      width: 35,
      height: 35,
      borderRadius: 17.5,
      backgroundColor: '#111827',
    },
    publicCrewAvatarFallback: {
      width: 35,
      height: 35,
      borderRadius: 17.5,
      backgroundColor: '#1E1B4B',
      alignItems: 'center',
      justifyContent: 'center',
    },
    publicCrewAvatarInitials: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '900',
    },
    publicCrewOnlinePip: {
      position: 'absolute',
      right: -1,
      bottom: -1,
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: '#D96BE8',
      borderWidth: 2,
      borderColor: '#06070B',
    },
    publicCrewTag: {
      marginTop: 2,
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 999,
      backgroundColor: 'rgba(6, 10, 18, 0.9)',
      borderWidth: 1,
      borderColor: 'rgba(217, 107, 232, 0.55)',
    },
    publicCrewTagName: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '800',
    },
    meMarkerLabel: {
      marginTop: -2,
      backgroundColor: 'rgba(10, 18, 28, 0.92)',
      paddingHorizontal: 7,
      paddingVertical: 2,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      alignItems: 'center',
      justifyContent: 'center',
      minWidth: 48,
    },
    meMarkerLabelText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '800',
    },
    meMarkerLabelSubtext: {
      color: '#38BDF8',
      fontSize: 8.5,
      fontWeight: '700',
      marginTop: 0.5,
    },
    zoomControls: {
      position: 'absolute',
      left: 16,
      top: '23%',
      overflow: 'hidden',
      backgroundColor: isDark ? 'rgba(18, 20, 32, 0.56)' : 'rgba(255, 255, 255, 0.78)',
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(255, 255, 255, 0.9)',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.25,
      shadowRadius: 14,
      elevation: 6,
    },
    zoomButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    mode3DText: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    zoomDivider: {
      width: '62%',
      height: StyleSheet.hairlineWidth,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.12)',
    },
    actionControls: {
      position: 'absolute',
      left: 16,
      top: '40%',
      gap: 8,
      zIndex: 1000,
      alignItems: 'flex-start',
    },
    actionButton: {
      flexDirection: 'row',
      alignItems: 'center',
      overflow: 'hidden',
      paddingHorizontal: 13,
      paddingVertical: 9,
      borderRadius: 20,
      backgroundColor: isDark ? 'rgba(18, 24, 34, 0.62)' : 'rgba(255, 255, 255, 0.82)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(114, 221, 225, 0.42)' : 'rgba(47, 175, 192, 0.35)',
      gap: 6,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.24,
      shadowRadius: 12,
      elevation: 5,
    },
    actionButtonSecondary: {
      borderColor: isDark ? 'rgba(217, 107, 232, 0.44)' : 'rgba(201, 87, 216, 0.35)',
    },
    actionButtonText: {
      color: theme.colors.text,
      fontSize: 12.5,
      fontWeight: '800',
    },
  });
