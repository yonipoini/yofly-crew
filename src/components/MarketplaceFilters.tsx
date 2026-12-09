import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppTheme, useTheme } from '../theme/theme';
import { getListingCategoryLabel, ListingCategory } from '../types/marketplace';
import { AirportSearchService } from '../services/AirportSearchService';

interface MarketplaceFiltersProps {
  selectedAirport: string;
  selectedCategory: ListingCategory | 'ALL';
  localOnly?: boolean;
  browseLayoutMode?: 'LIST' | 'MAP';
  radiusMiles?: number;
  showLayoutToggle?: boolean;
  compactHorizontalPadding?: boolean;
  onSelectAirport: (code: string) => void;
  onSelectCategory: (cat: ListingCategory | 'ALL') => void;
  onToggleLocalOnly?: () => void;
  onSelectBrowseLayoutMode?: (mode: 'LIST' | 'MAP') => void;
  onSelectRadiusMiles?: (miles: number) => void;
}

const CATEGORY_OPTIONS: Array<{ id: ListingCategory | 'ALL'; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: ListingCategory.CRASH_PAD, label: getListingCategoryLabel(ListingCategory.CRASH_PAD) },
  { id: ListingCategory.PRIVATE_ROOM, label: getListingCategoryLabel(ListingCategory.PRIVATE_ROOM) },
  { id: ListingCategory.ITEM, label: getListingCategoryLabel(ListingCategory.ITEM) },
  { id: ListingCategory.SERVICE, label: getListingCategoryLabel(ListingCategory.SERVICE) },
];

const RADIUS_OPTIONS = [5, 10, 25, 50];

export const MarketplaceFilters: React.FC<MarketplaceFiltersProps> = ({
  selectedAirport,
  selectedCategory,
  localOnly = false,
  browseLayoutMode = 'LIST',
  radiusMiles = 25,
  showLayoutToggle = false,
  compactHorizontalPadding = false,
  onSelectAirport,
  onSelectCategory,
  onToggleLocalOnly,
  onSelectBrowseLayoutMode,
  onSelectRadiusMiles,
}) => {
  const { theme } = useTheme();
  const styles = React.useMemo(
    () => createStyles(theme, compactHorizontalPadding),
    [theme, compactHorizontalPadding]
  );
  const [airportQuery, setAirportQuery] = React.useState(selectedAirport === 'ANY' ? '' : selectedAirport);
  const selectedAirportDetails =
    selectedAirport === 'ANY' ? null : AirportSearchService.getAirportByCode(selectedAirport);
  const airportSuggestions = React.useMemo(
    () =>
      airportQuery.trim().length > 0 && airportQuery.trim().toUpperCase() !== selectedAirport
        ? AirportSearchService.searchUsAirports(airportQuery, 5)
        : [],
    [airportQuery, selectedAirport]
  );

  React.useEffect(() => {
    setAirportQuery(selectedAirport === 'ANY' ? '' : selectedAirport);
  }, [selectedAirport]);

  const handleAirportQueryChange = (value: string) => {
    const nextValue = value.toUpperCase();
    setAirportQuery(nextValue);

    if (!nextValue.trim()) {
      onSelectAirport('ANY');
      return;
    }

    const exactAirport = AirportSearchService.resolveUsAirport(nextValue);
    if (exactAirport) {
      onSelectAirport(exactAirport.code);
    }
  };

  const handleSelectAirport = (airportCode: string) => {
    setAirportQuery(airportCode);
    onSelectAirport(airportCode);
  };

  const handleClearAirport = () => {
    setAirportQuery('');
    onSelectAirport('ANY');
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.airportSearchInputWrap}>
          <Ionicons name="search-outline" size={16} color={theme.colors.textMuted} />
          <TextInput
            value={airportQuery}
            onChangeText={handleAirportQueryChange}
            placeholder="Search airport code or city (e.g. MCO, JFK)"
            placeholderTextColor={theme.colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            style={styles.airportSearchInput}
            maxLength={40}
          />
          {selectedAirportDetails ? (
            <View style={styles.inlineAirportBadge}>
              <Text style={styles.inlineAirportBadgeText}>{selectedAirportDetails.code}</Text>
            </View>
          ) : null}
          {selectedAirport !== 'ANY' || airportQuery.trim().length > 0 ? (
            <TouchableOpacity
              style={styles.airportClearButton}
              onPress={handleClearAirport}
              accessibilityRole="button"
              accessibilityLabel="Clear airport filter"
            >
              <Ionicons name="close" size={14} color={theme.colors.text} />
            </TouchableOpacity>
          ) : null}
        </View>

        {showLayoutToggle && onSelectBrowseLayoutMode ? (
          <View style={styles.compactModeToggle}>
            <TouchableOpacity
              style={[styles.compactModeBtn, browseLayoutMode === 'LIST' && styles.compactModeBtnActive]}
              onPress={() => onSelectBrowseLayoutMode('LIST')}
              accessibilityLabel="List view"
            >
              <Ionicons
                name="list"
                size={16}
                color={browseLayoutMode === 'LIST' ? theme.colors.background : theme.colors.textMuted}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.compactModeBtn, browseLayoutMode === 'MAP' && styles.compactModeBtnActive]}
              onPress={() => onSelectBrowseLayoutMode('MAP')}
              accessibilityLabel="Map view"
            >
              <Ionicons
                name="map"
                size={15}
                color={browseLayoutMode === 'MAP' ? theme.colors.background : theme.colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {airportSuggestions.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {airportSuggestions.map((airport) => {
            const active = selectedAirport === airport.code;

            return (
              <TouchableOpacity
                key={airport.code}
                style={[styles.airportSuggestion, active && styles.airportSuggestionActive]}
                onPress={() => handleSelectAirport(airport.code)}
              >
                <Text style={[styles.airportSuggestionCode, active && styles.airportSuggestionCodeActive]}>
                  {airport.code}
                </Text>
                <Text
                  style={[styles.airportSuggestionName, active && styles.airportSuggestionNameActive]}
                  numberOfLines={1}
                >
                  {airport.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {selectedAirport !== 'ANY' && onSelectRadiusMiles ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          <View style={styles.radiusLabelChip}>
            <Ionicons name="radio-outline" size={13} color={theme.colors.accent} />
            <Text style={styles.radiusLabelText}>{selectedAirport} radius</Text>
          </View>
          {RADIUS_OPTIONS.map((miles) => {
            const active = radiusMiles === miles;

            return (
              <TouchableOpacity
                key={miles}
                style={[styles.radiusChip, active && styles.radiusChipActive]}
                onPress={() => onSelectRadiusMiles(miles)}
              >
                <Text style={[styles.radiusChipText, active && styles.radiusChipTextActive]}>
                  {miles} mi
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {onToggleLocalOnly ? (
          <TouchableOpacity
            style={[styles.pillChip, localOnly && styles.localChipActive]}
            onPress={onToggleLocalOnly}
          >
            <Ionicons
              name="location-outline"
              size={13}
              color={localOnly ? theme.colors.background : theme.colors.accent}
            />
            <Text style={[styles.pillChipText, localOnly && styles.pillChipTextActive]}>
              Local
            </Text>
          </TouchableOpacity>
        ) : null}
        {CATEGORY_OPTIONS.map((option) => {
          const active = selectedCategory === option.id;
          return (
            <TouchableOpacity
              key={option.id}
              style={[styles.pillChip, active && styles.pillChipActive]}
              onPress={() => onSelectCategory(option.id)}
            >
              <Text style={[styles.pillChipText, active && styles.pillChipTextActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const createStyles = (theme: AppTheme, compactHorizontalPadding: boolean) => {
  const horizontalPad = compactHorizontalPadding ? 0 : theme.spacing.md;
  return StyleSheet.create({
    container: {
      gap: 8,
      paddingTop: 2,
      paddingBottom: 10,
    },
    searchRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: horizontalPad,
    },
    row: {
      paddingHorizontal: horizontalPad,
      gap: 8,
      alignItems: 'center',
    },
    airportSearchInputWrap: {
      flex: 1,
      height: 40,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 11,
      gap: 8,
    },
    airportSearchInput: {
      flex: 1,
      color: theme.colors.text,
      fontSize: 13.5,
      fontWeight: '700',
      paddingVertical: 6,
      outlineStyle: 'none' as never,
    },
    inlineAirportBadge: {
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: 8,
      backgroundColor: theme.colors.primary + '22',
    },
    inlineAirportBadgeText: {
      color: theme.colors.primary,
      fontSize: 11,
      fontWeight: '900',
    },
    airportClearButton: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    compactModeToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 40,
      padding: 3,
      borderRadius: 12,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      gap: 2,
    },
    compactModeBtn: {
      width: 34,
      height: 32,
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    compactModeBtnActive: {
      backgroundColor: theme.colors.primary,
    },
    airportSuggestion: {
      maxWidth: 180,
      borderRadius: 11,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 10,
      paddingVertical: 7,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    airportSuggestionActive: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary + '22',
    },
    airportSuggestionCode: {
      color: theme.colors.text,
      fontSize: 12.5,
      fontWeight: '900',
    },
    airportSuggestionCodeActive: {
      color: theme.colors.primary,
    },
    airportSuggestionName: {
      flexShrink: 1,
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '600',
    },
    airportSuggestionNameActive: {
      color: theme.colors.text,
    },
    radiusLabelChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 6,
    },
    radiusLabelText: {
      color: theme.colors.textMuted,
      fontSize: 11.5,
      fontWeight: '800',
    },
    radiusChip: {
      borderRadius: theme.roundness.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 11,
      paddingVertical: 5,
    },
    radiusChipActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    radiusChipText: {
      color: theme.colors.textMuted,
      fontSize: 12,
      fontWeight: '800',
    },
    radiusChipTextActive: {
      color: theme.colors.background,
    },
    pillChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      borderRadius: theme.roundness.full,
      borderWidth: 1,
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 12,
      paddingVertical: 7,
    },
    pillChipActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    localChipActive: {
      backgroundColor: theme.colors.accent,
      borderColor: theme.colors.accent,
    },
    pillChipText: {
      color: theme.colors.text,
      fontSize: 12.5,
      fontWeight: '800',
    },
    pillChipTextActive: {
      color: theme.colors.background,
    },
  });
};
