import { Coordinates, CrewLocation, LocationType } from '../types/locations';

export interface AirportTerminalZone {
  id: string;
  name: string;
  shortLabel: string;
  subtitle: string;
  coordinate: Coordinates;
  delta?: number;
  levels?: string[];
  kind: 'TERMINAL' | 'CONCOURSE' | 'TRANSIT';
}

export interface AirportTransitRoute {
  id: string;
  name: string;
  shortLabel: string;
  mode: 'RAIL' | 'APM' | 'SHUTTLE' | 'WALK';
  color: string;
  frequency: string;
  securityScope: 'POST_SECURITY' | 'PRE_SECURITY' | 'REGIONAL';
  summary: string;
  /** [longitude, latitude][] GeoJSON order for Mapbox LineLayer */
  coordinates: [number, number][];
}

export interface AirportHubLayout {
  code: string;
  headline: string;
  transitTip: string;
  terminals: AirportTerminalZone[];
  transitRoutes: AirportTransitRoute[];
  curatedSpots: CrewLocation[];
}

const makeTransitSpot = (
  airportCode: string,
  id: string,
  name: string,
  shortLabel: string,
  latitude: number,
  longitude: number,
  address: string,
  crewTip: string,
  kind: 'SHUTTLE' | 'GROUND' | 'TERMINAL' = 'SHUTTLE',
  zone?: string,
  level?: string
): CrewLocation => ({
  id: `${airportCode.toLowerCase()}-transit-${id}`,
  airportCode,
  name,
  shortLabel,
  type: LocationType.SERVICE,
  coordinate: { latitude, longitude },
  address,
  rating: 4.7,
  reviewCount: 42,
  isCrewFavorite: true,
  source: 'airport',
  airportCore: true,
  airportCoreKind: kind,
  zone,
  level,
  crewTip,
  categoryHeadline: 'Airport Transit',
  categorySummary: crewTip,
});

const makeDiningSpot = (
  airportCode: string,
  id: string,
  name: string,
  shortLabel: string,
  type: LocationType,
  latitude: number,
  longitude: number,
  address: string,
  crewTip: string,
  zone?: string,
  level?: string
): CrewLocation => ({
  id: `${airportCode.toLowerCase()}-spot-${id}`,
  airportCode,
  name,
  shortLabel,
  type,
  coordinate: { latitude, longitude },
  address,
  rating: 4.4,
  reviewCount: 85,
  isCrewFavorite: false,
  source: 'airport',
  airportCore: false,
  zone,
  level,
  crewTip,
});

export const AIRPORT_HUB_LAYOUTS: Record<string, AirportHubLayout> = {
  MCO: {
    code: 'MCO',
    headline: 'Terminal A/B, Airsides 1–4, Terminal C & Brightline',
    transitTip:
      'Terminal Link APM connects Terminal A & B to Terminal C & Brightline South every 4 min (pre-security). Airside APM trams connect A/B to Gates 1–129.',
    terminals: [
      {
        id: 'MAIN_AB',
        name: 'Terminal A & B',
        shortLabel: 'A & B',
        subtitle: 'Levels 1–4 · Main Terminal',
        coordinate: { latitude: 28.4312, longitude: -81.3078 },
        delta: 0.0044,
        levels: ['4', '3', '2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'MAIN_C',
        name: 'Terminal C',
        shortLabel: 'Term C',
        subtitle: 'Levels 1–2 · South Complex',
        coordinate: { latitude: 28.4118, longitude: -81.3136 },
        delta: 0.0044,
        levels: ['2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'AS1',
        name: 'Gates 1–29',
        shortLabel: 'G 1–29',
        subtitle: 'Airside 1 · APM Tram',
        coordinate: { latitude: 28.4347, longitude: -81.3143 },
        delta: 0.0042,
        kind: 'CONCOURSE',
      },
      {
        id: 'AS3',
        name: 'Gates 30–59',
        shortLabel: 'G 30–59',
        subtitle: 'Airside 3 · APM Tram',
        coordinate: { latitude: 28.4268, longitude: -81.3137 },
        delta: 0.0042,
        kind: 'CONCOURSE',
      },
      {
        id: 'AS4',
        name: 'Gates 70–99',
        shortLabel: 'G 70–99',
        subtitle: 'Airside 4 · APM Tram',
        coordinate: { latitude: 28.4271, longitude: -81.3014 },
        delta: 0.0042,
        kind: 'CONCOURSE',
      },
      {
        id: 'AS2',
        name: 'Gates 100–129',
        shortLabel: 'G 100–129',
        subtitle: 'Airside 2 · APM Tram',
        coordinate: { latitude: 28.4352, longitude: -81.3016 },
        delta: 0.0042,
        kind: 'CONCOURSE',
      },
      {
        id: 'TRAIN',
        name: 'Brightline & Train Station',
        shortLabel: 'Brightline',
        subtitle: 'High-Speed Rail · South Terminal C',
        coordinate: { latitude: 28.4118, longitude: -81.309 },
        delta: 0.0042,
        kind: 'TRANSIT',
      },
    ],
    transitRoutes: [
      {
        id: 'mco-terminal-link',
        name: 'Terminal Link APM (A/B ↔ Terminal C)',
        shortLabel: 'Terminal Link Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 4 min · 4 min ride',
        securityScope: 'PRE_SECURITY',
        summary: 'Free automated train linking Main Terminal A & B directly to Terminal C and Brightline Station.',
        coordinates: [
          [-81.3078, 28.4302],
          [-81.3078, 28.4225],
          [-81.3084, 28.416],
          [-81.3092, 28.412],
          [-81.3125, 28.4118],
        ],
      },
      {
        id: 'mco-brightline',
        name: 'Brightline High-Speed Rail (MCO ↔ FLL / MIA)',
        shortLabel: 'Brightline Rail',
        mode: 'RAIL',
        color: '#FACC15',
        frequency: 'Hourly departures',
        securityScope: 'REGIONAL',
        summary: 'High-speed rail inside MCO South Train Station connecting Orlando to West Palm Beach, Boca Raton, Fort Lauderdale & Miami.',
        coordinates: [
          [-81.309, 28.4118],
          [-81.301, 28.4118],
          [-81.292, 28.4118],
        ],
      },
      {
        id: 'mco-apm-as1',
        name: 'Airside 1 APM Tram (Gates 1–29)',
        shortLabel: 'Tram · Gates 1–29',
        mode: 'APM',
        color: '#A855F7',
        frequency: 'Every 2 min',
        securityScope: 'POST_SECURITY',
        summary: 'Post-security tram from West Checkpoint (Main Terminal A/B) to Airside 1 (Gates 1–29).',
        coordinates: [
          [-81.3095, 28.4316],
          [-81.3143, 28.4347],
        ],
      },
      {
        id: 'mco-apm-as3',
        name: 'Airside 3 APM Tram (Gates 30–59)',
        shortLabel: 'Tram · Gates 30–59',
        mode: 'APM',
        color: '#A855F7',
        frequency: 'Every 2 min',
        securityScope: 'POST_SECURITY',
        summary: 'Post-security tram from West Checkpoint (Main Terminal A/B) to Airside 3 (Gates 30–59).',
        coordinates: [
          [-81.3095, 28.4304],
          [-81.3137, 28.4268],
        ],
      },
      {
        id: 'mco-apm-as2',
        name: 'Airside 2 APM Tram (Gates 100–129)',
        shortLabel: 'Tram · Gates 100–129',
        mode: 'APM',
        color: '#A855F7',
        frequency: 'Every 2 min',
        securityScope: 'POST_SECURITY',
        summary: 'Post-security tram from East Checkpoint (Main Terminal A/B) to Airside 2 (Gates 100–129).',
        coordinates: [
          [-81.3061, 28.4316],
          [-81.3016, 28.4352],
        ],
      },
      {
        id: 'mco-apm-as4',
        name: 'Airside 4 APM Tram (Gates 70–99)',
        shortLabel: 'Tram · Gates 70–99',
        mode: 'APM',
        color: '#A855F7',
        frequency: 'Every 2 min',
        securityScope: 'POST_SECURITY',
        summary: 'Post-security tram from East Checkpoint (Main Terminal A/B) to Airside 4 (Gates 70–99).',
        coordinates: [
          [-81.3061, 28.4304],
          [-81.3014, 28.4271],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot(
        'MCO',
        'brightline-station',
        'Brightline Orlando Airport Station',
        'Brightline Rail',
        28.4118,
        -81.3089,
        'South Terminal C · Train Station',
        'Direct high-speed rail from MCO to West Palm Beach, Boca Raton, Fort Lauderdale & Miami. Linked to A/B via Terminal Link APM.',
        'SHUTTLE',
        'Train Station',
        'Platform'
      ),
      makeTransitSpot(
        'MCO',
        'terminal-link-north',
        'Terminal Link APM Station (A/B → Terminal C)',
        'Train to Term C',
        28.4299,
        -81.3078,
        'Main Terminal A/B · Level 3 South',
        'Free 4-minute train from Main Terminal A/B to Terminal C and Brightline Station. Pre-security.',
        'SHUTTLE',
        'Main Terminal',
        'Level 3'
      ),
      makeTransitSpot(
        'MCO',
        'terminal-link-south',
        'Terminal Link APM Station (Terminal C → A/B)',
        'Train to A & B',
        28.412,
        -81.3106,
        'Terminal C · Level 2 Train Connector',
        'Free 4-minute train from Terminal C & Brightline back to Main Terminal A/B.',
        'SHUTTLE',
        'Terminal C',
        'Level 2'
      ),
    ],
  },

  FLL: {
    code: 'FLL',
    headline: 'Terminals 1, 2, 3, 4 · Free Shuttle & Brightline',
    transitTip:
      'Terminals 1–4 are separate buildings. Take the free Inter-Terminal Shuttle Bus on the Lower Arrivals Curb (every 10 min) between T1, T2, T3 & T4, or walk the covered path between T3 & T4. Brightline & Tri-Rail shuttles also pick up curbside.',
    terminals: [
      {
        id: 'T1',
        name: 'Terminal 1 (Yellow)',
        shortLabel: 'Term 1',
        subtitle: 'Concourses A, B, C · Skybridge to Rental Cars',
        coordinate: { latitude: 26.0736, longitude: -80.1437 },
        delta: 0.0044,
        levels: ['2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'T2',
        name: 'Terminal 2 (Red)',
        shortLabel: 'Term 2',
        subtitle: 'Concourse D · Delta & Air Canada',
        coordinate: { latitude: 26.0719, longitude: -80.1404 },
        delta: 0.0042,
        levels: ['2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'T3',
        name: 'Terminal 3 (Purple)',
        shortLabel: 'Term 3',
        subtitle: 'Concourses E & F · JetBlue / American',
        coordinate: { latitude: 26.0706, longitude: -80.1376 },
        delta: 0.0042,
        levels: ['2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'T4',
        name: 'Terminal 4 (Green)',
        shortLabel: 'Term 4',
        subtitle: 'Concourse G · Spirit & International',
        coordinate: { latitude: 26.0695, longitude: -80.1348 },
        delta: 0.0042,
        levels: ['2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'RCC',
        name: 'Rental Car & Transit Hub',
        shortLabel: 'Transit/RCC',
        subtitle: 'Rental Cars, Shuttles & Brightline Pickup',
        coordinate: { latitude: 26.0751, longitude: -80.1445 },
        delta: 0.0042,
        kind: 'TRANSIT',
      },
    ],
    transitRoutes: [
      {
        id: 'fll-terminal-shuttle',
        name: 'FLL Free Inter-Terminal Shuttle Bus (T1 ↔ T4)',
        shortLabel: 'T1–T4 Free Shuttle',
        mode: 'SHUTTLE',
        color: '#38BDF8',
        frequency: 'Every 10 min · 24/7',
        securityScope: 'PRE_SECURITY',
        summary: 'Free airport shuttle bus looping Terminals 1, 2, 3, 4 and the Rental Car Center on the Lower Level Arrivals curb.',
        coordinates: [
          [-80.1445, 26.0751],
          [-80.1437, 26.0736],
          [-80.1404, 26.0719],
          [-80.1376, 26.0706],
          [-80.1348, 26.0695],
        ],
      },
      {
        id: 'fll-t3-t4-connector',
        name: 'T3 ↔ T4 Post-Security Connector Walkway',
        shortLabel: 'T3↔T4 Walk',
        mode: 'WALK',
        color: '#10B981',
        frequency: '5 min walk',
        securityScope: 'POST_SECURITY',
        summary: 'Indoor airside walkway connecting Terminal 3 (Concourses E/F) and Terminal 4 (Concourse G) without re-clearing TSA.',
        coordinates: [
          [-80.1372, 26.0701],
          [-80.1353, 26.0694],
        ],
      },
      {
        id: 'fll-brightline-connector',
        name: 'Brightline Fort Lauderdale Connector',
        shortLabel: 'Brightline Shuttle',
        mode: 'RAIL',
        color: '#FACC15',
        frequency: 'Every 30 min · 15 min ride',
        securityScope: 'REGIONAL',
        summary: 'Dedicated Brightline shuttle from FLL Lower Arrivals Curb directly to Downtown Fort Lauderdale Brightline Station (Miami, Boca, WPB, Orlando MCO).',
        coordinates: [
          [-80.1437, 26.0736],
          [-80.1458, 26.0762],
          [-80.1462, 26.0815],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot(
        'FLL',
        'shuttle-t1',
        'Inter-Terminal Shuttle & Brightline Pickup (T1)',
        'T1 Shuttle & Brightline',
        26.0739,
        -80.1439,
        'Terminal 1 · Lower Arrivals Curb',
        'Free T1–T4 terminal bus every 10 min + Brightline Connector & Tri-Rail shuttles. Skybridge leads straight to Rental Car Center.',
        'SHUTTLE',
        'T1',
        'Level 1'
      ),
      makeTransitSpot(
        'FLL',
        'shuttle-t2',
        'Inter-Terminal Shuttle Stop (Terminal 2)',
        'T2 Shuttle Bus',
        26.0722,
        -80.1406,
        'Terminal 2 · Lower Arrivals Curb',
        'Free bus connecting T2 to T1, T3, T4 and the Rental Car Center every 10 minutes.',
        'SHUTTLE',
        'T2',
        'Level 1'
      ),
      makeTransitSpot(
        'FLL',
        'shuttle-t3',
        'Inter-Terminal Shuttle & Tri-Rail Stop (T3)',
        'T3 Shuttle & Tri-Rail',
        26.0709,
        -80.1379,
        'Terminal 3 · Lower Arrivals Curb',
        'Free inter-terminal shuttle to T1/T2/T4 plus free Tri-Rail shuttle. Indoor post-security walkway links T3 to T4.',
        'SHUTTLE',
        'T3',
        'Level 1'
      ),
      makeTransitSpot(
        'FLL',
        'shuttle-t4',
        'Inter-Terminal Shuttle & Brightline Stop (T4)',
        'T4 Shuttle & Brightline',
        26.0698,
        -80.1351,
        'Terminal 4 · Lower Arrivals Curb',
        'Free shuttle bus to T1, T2, T3 & Rental Car Center. Also connects to Brightline & Tri-Rail shuttles.',
        'SHUTTLE',
        'T4',
        'Level 1'
      ),
      makeTransitSpot(
        'FLL',
        'rcc-hub',
        'FLL Rental Car Center & Crew Shuttles',
        'Rental Cars / Shuttles',
        26.0751,
        -80.1445,
        'Cypress Garage / Rental Car Center',
        'Direct skybridge from Terminal 1; free bus from T2, T3 & T4. Hotel & crew van pickups on Ground Level.',
        'GROUND',
        'RCC',
        'Level 1'
      ),
      makeDiningSpot(
        'FLL',
        't1-shula-burger',
        'Shula Burger (FLL Terminal 1)',
        'Shula Burger',
        LocationType.RESTAURANT,
        26.0734,
        -80.1443,
        'Terminal 1 · Concourse B',
        'Popular crew burger stop right past Terminal 1 security.',
        'T1',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't1-starbucks',
        'Starbucks (FLL Terminal 1)',
        'Starbucks T1',
        LocationType.COFFEE,
        26.0737,
        -80.1432,
        'Terminal 1 · Concourse C',
        'Fast coffee reset near Concourse B/C gates.',
        'T1',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't2-dunkin',
        "Dunkin' (FLL Terminal 2)",
        "Dunkin' T2",
        LocationType.COFFEE,
        26.0717,
        -80.1402,
        'Terminal 2 · Concourse D',
        'Quick coffee & breakfast stop in Delta Terminal 2.',
        'T2',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't2-delta-sky-club',
        'Delta Sky Club (FLL Terminal 2)',
        'Delta Sky Club',
        LocationType.LOUNGE,
        26.0715,
        -80.1407,
        'Terminal 2 · Concourse D',
        'Main lounge in Terminal 2 near Gate D3.',
        'T2',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't3-roccos-tacos',
        "Rocco's Tacos & Tequila Bar (FLL T3)",
        "Rocco's Tacos",
        LocationType.RESTAURANT,
        26.0704,
        -80.1373,
        'Terminal 3 · Concourse E/F',
        'Great sit-down Mexican food & bar between Concourse E and F.',
        'T3',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't3-dunkin',
        "Dunkin' (FLL Terminal 3)",
        "Dunkin' T3",
        LocationType.COFFEE,
        26.0707,
        -80.1381,
        'Terminal 3 · Concourse F',
        'Coffee & quick grab-and-go in JetBlue/AA Terminal 3.',
        'T3',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't4-burgerfi',
        'BurgerFi (FLL Terminal 4)',
        'BurgerFi T4',
        LocationType.RESTAURANT,
        26.0692,
        -80.1345,
        'Terminal 4 · Concourse G',
        'Fresh burgers & fries inside Concourse G.',
        'T4',
        'Level 2'
      ),
      makeDiningSpot(
        'FLL',
        't4-starbucks',
        'Starbucks (FLL Terminal 4)',
        'Starbucks T4',
        LocationType.COFFEE,
        26.0695,
        -80.1353,
        'Terminal 4 · Concourse G',
        'Coffee reset near Concourse G gates and T3 walkway.',
        'T4',
        'Level 2'
      ),
    ],
  },

  JFK: {
    code: 'JFK',
    headline: 'Terminals 1, 4, 5, 7, 8 · AirTrain JFK',
    transitTip:
      'AirTrain JFK loops all terminals (T1, T4, T5, T7, T8) free of charge every 4–8 min, and links to Federal Circle Rental Cars, Jamaica Station (LIRR/E/J/Z), and Howard Beach (A train).',
    terminals: [
      { id: 'T1', name: 'Terminal 1', shortLabel: 'T1', subtitle: 'International · Levels 1–3', coordinate: { latitude: 40.6435, longitude: -73.7895 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'T4', name: 'Terminal 4', shortLabel: 'T4', subtitle: 'Delta & Intl · Levels 1–4', coordinate: { latitude: 40.6425, longitude: -73.7785 }, delta: 0.0045, levels: ['4', '3', '2', '1'], kind: 'TERMINAL' },
      { id: 'T5', name: 'Terminal 5', shortLabel: 'T5', subtitle: 'JetBlue · Levels 1–3', coordinate: { latitude: 40.646, longitude: -73.7745 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'T7', name: 'Terminal 7', shortLabel: 'T7', subtitle: 'Levels 1–3', coordinate: { latitude: 40.6475, longitude: -73.7725 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'T8', name: 'Terminal 8', shortLabel: 'T8', subtitle: 'American & Oneworld · Levels 1–3', coordinate: { latitude: 40.647, longitude: -73.7885 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'TWA', name: 'TWA Hotel', shortLabel: 'TWA', subtitle: 'Connected to T5', coordinate: { latitude: 40.6455, longitude: -73.7775 }, delta: 0.0038, levels: ['2', '1'], kind: 'CONCOURSE' },
      { id: 'FED_CIRCLE', name: 'Federal Circle', shortLabel: 'Fed Circle', subtitle: 'Rental Cars & AirTrain Hub', coordinate: { latitude: 40.6586, longitude: -73.807 }, delta: 0.0042, kind: 'TRANSIT' },
    ],
    transitRoutes: [
      {
        id: 'jfk-airtrain-loop',
        name: 'AirTrain JFK All-Terminals Loop',
        shortLabel: 'AirTrain JFK',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 4–8 min · Free between terminals',
        securityScope: 'PRE_SECURITY',
        summary: 'Automated elevated train connecting T1, T4, T5, T7, T8, Federal Circle Rental Cars, and NYC Subway/LIRR.',
        coordinates: [
          [-73.7895, 40.6435],
          [-73.7785, 40.6425],
          [-73.7745, 40.646],
          [-73.7725, 40.6475],
          [-73.7885, 40.647],
          [-73.7895, 40.6435],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('JFK', 'airtrain-t4', 'AirTrain JFK Station (Terminal 4)', 'AirTrain T4', 40.6437, -73.7795, 'Terminal 4 · AirTrain Mezzanine', 'Free train to all terminals (T1, T5, T7, T8) and Federal Circle; paid exit at Jamaica/Howard Beach.', 'SHUTTLE', 'T4', 'Level 3'),
      makeTransitSpot('JFK', 'airtrain-fed', 'AirTrain Federal Circle (Rental Cars)', 'Federal Circle AirTrain', 40.6586, -73.807, 'Federal Circle Station', 'Main Rental Car & hotel shuttle hub for all JFK terminals.', 'SHUTTLE', 'FED_CIRCLE', 'Level 2'),
    ],
  },

  MIA: {
    code: 'MIA',
    headline: 'North (D), Central (E–G), South (H–J) · Skytrain & MIA Mover',
    transitTip:
      'MIA Mover free automated train links the airport to the Rental Car Center, Metrorail & Tri-Rail. Skytrain runs post-security along Concourse D (1 mile long).',
    terminals: [
      { id: 'NORTH_D', name: 'North Terminal (Concourse D)', shortLabel: 'North D', subtitle: 'American Hub · Skytrain Gates D1–D60', coordinate: { latitude: 25.7985, longitude: -80.278 }, delta: 0.005, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'CENTRAL_EG', name: 'Central Terminal (E, F, G)', shortLabel: 'Central E–G', subtitle: 'Concourses E, F & G', coordinate: { latitude: 25.7955, longitude: -80.2768 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'SOUTH_HJ', name: 'South Terminal (H & J)', shortLabel: 'South H–J', subtitle: 'Delta, United & Intl', coordinate: { latitude: 25.7924, longitude: -80.2788 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'MIA_MOVER', name: 'MIA Mover & Intermodal Hub', shortLabel: 'MIA Mover', subtitle: 'Rental Cars, Metrorail & Tri-Rail', coordinate: { latitude: 25.7959, longitude: -80.2643 }, delta: 0.0045, kind: 'TRANSIT' },
    ],
    transitRoutes: [
      {
        id: 'mia-mover',
        name: 'MIA Mover (Terminals ↔ Rental Cars / Rail)',
        shortLabel: 'MIA Mover',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 3 min · Free',
        securityScope: 'PRE_SECURITY',
        summary: 'Level 3 automated train connecting MIA terminals to Rental Car Center, Metrorail Orange Line (to Brightline MiamiCentral) & Tri-Rail.',
        coordinates: [
          [-80.2762, 25.7958],
          [-80.27, 25.7958],
          [-80.2643, 25.7959],
        ],
      },
      {
        id: 'mia-skytrain',
        name: 'Concourse D Skytrain (Gates D1–D60)',
        shortLabel: 'D Skytrain',
        mode: 'APM',
        color: '#A855F7',
        frequency: 'Every 3 min',
        securityScope: 'POST_SECURITY',
        summary: 'Elevated indoor train running the full length of Concourse D (4 stations: D17, D24, D29, D46).',
        coordinates: [
          [-80.2855, 25.7985],
          [-80.278, 25.7985],
          [-80.2705, 25.7985],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('MIA', 'mia-mover-station', 'MIA Mover Station (Level 3)', 'MIA Mover Train', 25.7958, -80.2755, 'Level 3 · Between Dolphin & Flamingo Garages', 'Free train to Rental Car Center, Metrorail Orange Line (direct to Downtown/Brightline), and Tri-Rail.', 'SHUTTLE', 'CENTRAL_EG', 'Level 3'),
      makeTransitSpot('MIA', 'mic-station', 'Miami Intermodal Center (Metrorail / Tri-Rail)', 'Metrorail & Tri-Rail', 25.7959, -80.2643, 'Miami Intermodal Center', 'Orange Line Metrorail connects to Brightline MiamiCentral; Tri-Rail connects north to FLL & West Palm Beach.', 'SHUTTLE', 'MIA_MOVER', 'Level 1'),
    ],
  },

  ATL: {
    code: 'ATL',
    headline: 'Domestic T, Concourses A–F & Intl · Plane Train & SkyTrain',
    transitTip:
      'The underground Plane Train connects Domestic Terminal (T), Concourses A–E, and International Concourse F every 90 seconds (post-security). SkyTrain links Domestic to Rental Cars & Gateway hotels.',
    terminals: [
      { id: 'DOM_T', name: 'Domestic & Concourse T', shortLabel: 'Term T', subtitle: 'North/South Baggage & MARTA', coordinate: { latitude: 33.6407, longitude: -84.4441 }, delta: 0.0045, levels: ['2', '1'], kind: 'TERMINAL' },
      { id: 'CONC_A', name: 'Concourse A', shortLabel: 'Conc A', subtitle: 'Delta Domestic Gates', coordinate: { latitude: 33.6407, longitude: -84.4392 }, delta: 0.0042, kind: 'CONCOURSE' },
      { id: 'CONC_B', name: 'Concourse B', shortLabel: 'Conc B', subtitle: 'Delta Domestic Gates', coordinate: { latitude: 33.6407, longitude: -84.4357 }, delta: 0.0042, kind: 'CONCOURSE' },
      { id: 'CONC_C', name: 'Concourse C', shortLabel: 'Conc C', subtitle: 'Southwest & Delta', coordinate: { latitude: 33.6407, longitude: -84.4322 }, delta: 0.0042, kind: 'CONCOURSE' },
      { id: 'CONC_D', name: 'Concourse D', shortLabel: 'Conc D', subtitle: 'Multi-Airline Gates', coordinate: { latitude: 33.6407, longitude: -84.4287 }, delta: 0.0042, kind: 'CONCOURSE' },
      { id: 'CONC_E', name: 'Concourse E', shortLabel: 'Conc E', subtitle: 'International Gates', coordinate: { latitude: 33.6407, longitude: -84.4252 }, delta: 0.0042, kind: 'CONCOURSE' },
      { id: 'INTL_F', name: 'International (Concourse F)', shortLabel: 'Intl F', subtitle: 'Maynard Jackson Intl Terminal', coordinate: { latitude: 33.6407, longitude: -84.4198 }, delta: 0.0045, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'atl-plane-train',
        name: 'ATL Plane Train (T ↔ A, B, C, D, E, F)',
        shortLabel: 'Plane Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 90 sec',
        securityScope: 'POST_SECURITY',
        summary: 'Underground automated train linking Domestic Terminal T and Concourses A, B, C, D, E & International Concourse F.',
        coordinates: [
          [-84.4441, 33.6407],
          [-84.4392, 33.6407],
          [-84.4357, 33.6407],
          [-84.4322, 33.6407],
          [-84.4287, 33.6407],
          [-84.4252, 33.6407],
          [-84.4198, 33.6407],
        ],
      },
      {
        id: 'atl-skytrain',
        name: 'ATL SkyTrain (Domestic ↔ Rental Cars / Hotels)',
        shortLabel: 'ATL SkyTrain',
        mode: 'RAIL',
        color: '#FACC15',
        frequency: 'Every 3 min · Free',
        securityScope: 'PRE_SECURITY',
        summary: 'Elevated train west of Domestic Terminal connecting to Gateway Crew Hotels & Rental Car Center.',
        coordinates: [
          [-84.4465, 33.6407],
          [-84.4555, 33.6412],
          [-84.4628, 33.642],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('ATL', 'plane-train-t', 'Plane Train & MARTA Station (Domestic)', 'Plane Train / MARTA', 33.6407, -84.4462, 'Domestic Terminal West', 'Direct MARTA rail to Downtown/Midtown Atlanta + Plane Train to Concourses A–F.', 'SHUTTLE', 'DOM_T', 'Level 1'),
    ],
  },

  DFW: {
    code: 'DFW',
    headline: 'Terminals A, B, C, D, E · Skylink & Terminal Link',
    transitTip:
      'Skylink elevated train connects ALL 5 terminals (A–E) every 2 minutes post-security (max 9 min ride). Pre-security, take the free Terminal Link van on the Upper Departures curb.',
    terminals: [
      { id: 'TA', name: 'Terminal A', shortLabel: 'Term A', subtitle: 'American · DART Rail Station', coordinate: { latitude: 32.9052, longitude: -97.0365 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'TB', name: 'Terminal B', shortLabel: 'Term B', subtitle: 'American Eagle · TEXRail', coordinate: { latitude: 32.9052, longitude: -97.0442 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'TC', name: 'Terminal C', shortLabel: 'Term C', subtitle: 'American Domestic', coordinate: { latitude: 32.8975, longitude: -97.0365 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'TD', name: 'Terminal D', shortLabel: 'Term D', subtitle: 'International & Grand Hyatt', coordinate: { latitude: 32.8975, longitude: -97.0442 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'TE', name: 'Terminal E', shortLabel: 'Term E', subtitle: 'Delta, United, Spirit, JetBlue', coordinate: { latitude: 32.8898, longitude: -97.0365 }, delta: 0.005, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'dfw-skylink',
        name: 'DFW Skylink Train (Terminals A–E)',
        shortLabel: 'Skylink Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 2 min · 24/7',
        securityScope: 'POST_SECURITY',
        summary: 'High-speed bi-directional post-security loop train connecting all 5 DFW terminals (2 stations per terminal).',
        coordinates: [
          [-97.0365, 32.9052],
          [-97.0365, 32.8975],
          [-97.0365, 32.8898],
          [-97.0442, 32.8975],
          [-97.0442, 32.9052],
          [-97.0365, 32.9052],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('DFW', 'dart-a', 'DART Orange Line Station (Terminal A)', 'DART Rail (Term A)', 32.9073, -97.0365, 'Terminal A · Lower Level A10', 'Direct light rail from DFW Terminal A to Downtown Dallas.', 'SHUTTLE', 'TA', 'Level 1'),
      makeTransitSpot('DFW', 'texrail-b', 'TEXRail Station (Terminal B)', 'TEXRail (Term B)', 32.9073, -97.0442, 'Terminal B · Lower Level B30', 'Commuter rail from DFW Terminal B to Grapevine & Downtown Fort Worth.', 'SHUTTLE', 'TB', 'Level 1'),
    ],
  },

  ORD: {
    code: 'ORD',
    headline: 'Terminals 1, 2, 3 & Intl Terminal 5 · ATS Train & CTA Blue Line',
    transitTip:
      'Terminals 1, 2 & 3 are connected post-security by indoor walkways. Take the free 24/7 ATS Train to reach International Terminal 5 and the Multi-Modal Rental Car Facility.',
    terminals: [
      { id: 'T1', name: 'Terminal 1', shortLabel: 'Term 1', subtitle: 'United · Concourses B & C', coordinate: { latitude: 41.9765, longitude: -87.9056 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'T2', name: 'Terminal 2', shortLabel: 'Term 2', subtitle: 'Concourses E & F', coordinate: { latitude: 41.9788, longitude: -87.9038 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'T3', name: 'Terminal 3', shortLabel: 'Term 3', subtitle: 'American · Concourses G, H, K, L', coordinate: { latitude: 41.9794, longitude: -87.9012 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'T5', name: 'Terminal 5 (Intl)', shortLabel: 'Term 5', subtitle: 'Delta & International · ATS Train', coordinate: { latitude: 41.9746, longitude: -87.8891 }, delta: 0.005, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'ord-ats',
        name: 'O’Hare ATS Train (T1–T3 ↔ Terminal 5 & Rental Cars)',
        shortLabel: 'ORD ATS Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 3–5 min · 24/7',
        securityScope: 'PRE_SECURITY',
        summary: 'Free automated train linking Terminals 1, 2, 3, International Terminal 5, and the Multi-Modal Facility (Rental Cars/Metra).',
        coordinates: [
          [-87.9056, 41.9765],
          [-87.9038, 41.9788],
          [-87.9012, 41.9794],
          [-87.8891, 41.9746],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('ORD', 'cta-blue', 'CTA Blue Line Train Station', 'CTA Blue Line', 41.9776, -87.9042, 'Lower Level · Between T1, T2 & T3', '24/7 rail straight to Downtown Chicago Loop (~45 min).', 'SHUTTLE', 'T2', 'Level 1'),
    ],
  },

  LAX: {
    code: 'LAX',
    headline: 'Terminals 1–8 & Tom Bradley Intl · Terminal Loop Shuttle',
    transitTip:
      'All LAX terminals (T1–T8 + TBIT) are connected post-security via airside walkways/tunnels! Pre-security, take the free Airline Connections "A" Shuttle on the Lower Arrivals curb.',
    terminals: [
      { id: 'T1_3', name: 'Terminals 1–3', shortLabel: 'T1–T3', subtitle: 'Southwest & Delta', coordinate: { latitude: 33.9457, longitude: -118.404 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'TBIT', name: 'Tom Bradley Intl (TBIT)', shortLabel: 'TBIT', subtitle: 'International & West Gates', coordinate: { latitude: 33.9438, longitude: -118.4092 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'T4_6', name: 'Terminals 4–6', shortLabel: 'T4–T6', subtitle: 'American, JetBlue, Alaska', coordinate: { latitude: 33.9422, longitude: -118.4058 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'T7_8', name: 'Terminals 7–8', shortLabel: 'T7–T8', subtitle: 'United Hub', coordinate: { latitude: 33.9422, longitude: -118.4005 }, delta: 0.0045, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'lax-loop-a',
        name: 'LAX Free Terminal Loop Shuttle (Route A)',
        shortLabel: 'Terminal Shuttle A',
        mode: 'SHUTTLE',
        color: '#38BDF8',
        frequency: 'Every 10 min · 24/7',
        securityScope: 'PRE_SECURITY',
        summary: 'Free horseshoe loop bus connecting Terminals 1 through 8 and Tom Bradley Intl on the Lower Arrivals Level.',
        coordinates: [
          [-118.4015, 33.9457],
          [-118.4075, 33.9455],
          [-118.4092, 33.9438],
          [-118.4075, 33.9422],
          [-118.4005, 33.9422],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('LAX', 'lax-it', 'LAX-it Rideshare & Taxi Lot (Shuttle)', 'LAX-it Rideshare', 33.9462, -118.3976, 'East of Terminal 1', 'Take the free green LAX-it shuttle from any terminal (or 5 min walk from T1) for Uber, Lyft & Taxis.', 'SHUTTLE', 'T1_3', 'Level 1'),
    ],
  },

  EWR: {
    code: 'EWR',
    headline: 'Terminals A, B, C · AirTrain Newark',
    transitTip:
      'AirTrain Newark connects Terminals A, B & C plus NJ Transit/Amtrak Rail Station. Note: Terminal A AirTrain station requires a short free shuttle bus or covered walk to the new Terminal A.',
    terminals: [
      { id: 'TA', name: 'Terminal A', shortLabel: 'Term A', subtitle: 'New Terminal A (AA, Delta, JetBlue, UA)', coordinate: { latitude: 40.6845, longitude: -74.1874 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'TB', name: 'Terminal B', shortLabel: 'Term B', subtitle: 'International & Spirit', coordinate: { latitude: 40.6905, longitude: -74.1774 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TC', name: 'Terminal C', shortLabel: 'Term C', subtitle: 'United Hub', coordinate: { latitude: 40.696, longitude: -74.1771 }, delta: 0.005, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'ewr-airtrain',
        name: 'AirTrain Newark (T-A, T-B, T-C ↔ NJ Transit)',
        shortLabel: 'AirTrain Newark',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 3–5 min · 24/7',
        securityScope: 'PRE_SECURITY',
        summary: 'Monorail connecting Terminals A, B & C, Rental Cars, and Newark Airport Rail Station (NJ Transit to NYC Penn Station).',
        coordinates: [
          [-74.1874, 40.6845],
          [-74.1774, 40.6905],
          [-74.1771, 40.696],
        ],
      },
    ],
    curatedSpots: [],
  },

  DEN: {
    code: 'DEN',
    headline: 'Jeppesen Terminal & Concourses A, B, C · AGTS Train',
    transitTip:
      'Underground AGTS train is the ONLY way to reach Concourses B & C (Concourse A also has a pedestrian bridge). RTD A-Line train departs South Terminal for Union Station.',
    terminals: [
      { id: 'MAIN', name: 'Jeppesen Terminal', shortLabel: 'Main Term', subtitle: 'Check-In, Security & RTD A-Line', coordinate: { latitude: 39.8493, longitude: -104.6738 }, delta: 0.005, levels: ['6', '5', '4'], kind: 'TERMINAL' },
      { id: 'CONC_A', name: 'Concourse A', shortLabel: 'Conc A', subtitle: 'Delta, Frontier, Intl (Bridge + Train)', coordinate: { latitude: 39.8561, longitude: -104.6738 }, delta: 0.005, kind: 'CONCOURSE' },
      { id: 'CONC_B', name: 'Concourse B', shortLabel: 'Conc B', subtitle: 'United Hub (Train Only)', coordinate: { latitude: 39.8617, longitude: -104.6738 }, delta: 0.005, kind: 'CONCOURSE' },
      { id: 'CONC_C', name: 'Concourse C', shortLabel: 'Conc C', subtitle: 'Southwest & American (Train Only)', coordinate: { latitude: 39.8669, longitude: -104.6738 }, delta: 0.005, kind: 'CONCOURSE' },
    ],
    transitRoutes: [
      {
        id: 'den-agts',
        name: 'DEN Underground Train (Terminal ↔ A, B, C)',
        shortLabel: 'AGTS Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 2–3 min · 24/7',
        securityScope: 'POST_SECURITY',
        summary: 'Underground train linking Jeppesen Terminal to Concourses A, B, and C post-security.',
        coordinates: [
          [-104.6738, 39.8493],
          [-104.6738, 39.8561],
          [-104.6738, 39.8617],
          [-104.6738, 39.8669],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('DEN', 'rtd-a-line', 'RTD A-Line Rail Station (Downtown Denver)', 'RTD A-Line Train', 39.8473, -104.6738, 'South Transit Center · Level 1', 'Direct commuter rail from DEN to Denver Union Station every 15 min (~37 min ride).', 'SHUTTLE', 'MAIN', 'Level 1'),
    ],
  },

  SEA: {
    code: 'SEA',
    headline: 'Main Terminal, North & South Satellites · SEA Underground Train',
    transitTip:
      'North Loop & South Loop underground trains connect Main Terminal (Concourses A–D) to N Gates and S Gates every 2 min post-security. Link Light Rail connects via 4th-floor garage skybridge.',
    terminals: [
      { id: 'MAIN', name: 'Main Terminal (A–D)', shortLabel: 'Main A–D', subtitle: 'Central Terminal & Security', coordinate: { latitude: 47.4438, longitude: -122.3016 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'N_GATES', name: 'North Satellite (N Gates)', shortLabel: 'N Gates', subtitle: 'Alaska Hub · North Train Loop', coordinate: { latitude: 47.4502, longitude: -122.3029 }, delta: 0.0045, kind: 'CONCOURSE' },
      { id: 'S_GATES', name: 'South Satellite (S Gates)', shortLabel: 'S Gates', subtitle: 'Delta & Intl · South Train Loop', coordinate: { latitude: 47.4383, longitude: -122.303 }, delta: 0.0045, kind: 'CONCOURSE' },
    ],
    transitRoutes: [
      {
        id: 'sea-train',
        name: 'SEA Underground Train (Main ↔ N & S Gates)',
        shortLabel: 'SEA Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 2 min',
        securityScope: 'POST_SECURITY',
        summary: 'Underground transit loops linking Main Terminal Concourses A–D with North (N) and South (S) Satellites.',
        coordinates: [
          [-122.3029, 47.4502],
          [-122.3016, 47.4438],
          [-122.303, 47.4383],
        ],
      },
    ],
    curatedSpots: [
      makeTransitSpot('SEA', 'link-rail', 'Sound Transit Link Light Rail Station', 'Link Light Rail', 47.4445, -122.297, 'East of Parking Garage · Level 4 Skybridge', 'Direct light rail to Downtown Seattle & Bellevue via Level 4 garage walkway.', 'SHUTTLE', 'MAIN', 'Level 4'),
    ],
  },

  IAH: {
    code: 'IAH',
    headline: 'Terminals A, B, C, D, E · Skyway & Subway',
    transitTip:
      'Post-security: take the elevated Skyway train between ALL 5 terminals (A–E). Pre-security: take the underground Subway train between A–E and the Airport Marriott.',
    terminals: [
      { id: 'TA', name: 'Terminal A', shortLabel: 'Term A', subtitle: 'AA, Delta, JetBlue, Spirit', coordinate: { latitude: 29.9859, longitude: -95.3469 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TB', name: 'Terminal B', shortLabel: 'Term B', subtitle: 'United Express', coordinate: { latitude: 29.9862, longitude: -95.3414 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TC', name: 'Terminal C', shortLabel: 'Term C', subtitle: 'United Mainline', coordinate: { latitude: 29.9862, longitude: -95.3358 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TD_E', name: 'Terminals D & E', shortLabel: 'Term D/E', subtitle: 'United & International', coordinate: { latitude: 29.9862, longitude: -95.3303 }, delta: 0.0048, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'iah-skyway',
        name: 'IAH Skyway (Post-Security) & Subway (Pre-Security)',
        shortLabel: 'Skyway / Subway',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 2–3 min',
        securityScope: 'POST_SECURITY',
        summary: 'Skyway connects Terminals A–E post-security; underground Subway connects A–E and Marriott pre-security.',
        coordinates: [
          [-95.3469, 29.9859],
          [-95.3414, 29.9862],
          [-95.3358, 29.9862],
          [-95.3303, 29.9862],
        ],
      },
    ],
    curatedSpots: [],
  },

  PHX: {
    code: 'PHX',
    headline: 'Terminal 3 & Terminal 4 · PHX Sky Train',
    transitTip:
      'Free 24/7 PHX Sky Train connects Terminal 3, Terminal 4, Rental Car Center, Economy Parking, and Valley Metro Light Rail every 3–5 minutes.',
    terminals: [
      { id: 'T3', name: 'Terminal 3', shortLabel: 'Term 3', subtitle: 'Delta, United, JetBlue, Alaska', coordinate: { latitude: 33.435, longitude: -112.0082 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'T4', name: 'Terminal 4', shortLabel: 'Term 4', subtitle: 'American & Southwest Hub', coordinate: { latitude: 33.4354, longitude: -111.9998 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'RCC', name: 'Rental Car Center', shortLabel: 'Rental Cars', subtitle: 'PHX Sky Train West Terminus', coordinate: { latitude: 33.4328, longitude: -112.0265 }, delta: 0.0045, kind: 'TRANSIT' },
    ],
    transitRoutes: [
      {
        id: 'phx-sky-train',
        name: 'PHX Sky Train (Rental Cars ↔ T3 ↔ T4 ↔ Light Rail)',
        shortLabel: 'PHX Sky Train',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 3–5 min · 24/7 Free',
        securityScope: 'PRE_SECURITY',
        summary: 'Automated train linking Rental Car Center, Terminal 3, Terminal 4, and 44th St Valley Metro Rail.',
        coordinates: [
          [-112.0265, 33.4328],
          [-112.0082, 33.435],
          [-111.9998, 33.4354],
          [-111.9875, 33.4435],
        ],
      },
    ],
    curatedSpots: [],
  },

  SFO: {
    code: 'SFO',
    headline: 'Terminals 1, 2, 3 & International · AirTrain & BART',
    transitTip:
      'All SFO terminals are connected post-security by walkways AND pre-security by the free 24/7 AirTrain (Red & Blue lines). BART trains depart directly from the International Terminal.',
    terminals: [
      { id: 'T1', name: 'Harvey Milk Terminal 1', shortLabel: 'Term 1', subtitle: 'American, JetBlue, Southwest', coordinate: { latitude: 37.6143, longitude: -122.3872 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'T2', name: 'Terminal 2', shortLabel: 'Term 2', subtitle: 'Alaska, Delta, Air Canada', coordinate: { latitude: 37.6164, longitude: -122.3845 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'T3', name: 'Terminal 3', shortLabel: 'Term 3', subtitle: 'United Domestic Hub', coordinate: { latitude: 37.6186, longitude: -122.3866 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'INTL', name: 'International Terminal', shortLabel: 'Intl / BART', subtitle: 'Gates A & G · BART Station', coordinate: { latitude: 37.6156, longitude: -122.3902 }, delta: 0.0045, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'sfo-airtrain',
        name: 'SFO AirTrain (T1, T2, T3, Intl, BART & Rental Cars)',
        shortLabel: 'SFO AirTrain',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 4 min · 24/7 Free',
        securityScope: 'PRE_SECURITY',
        summary: 'Free automated loop linking all SFO terminals, BART station, Grand Hyatt, and Rental Car Center.',
        coordinates: [
          [-122.3872, 37.6143],
          [-122.3845, 37.6164],
          [-122.3866, 37.6186],
          [-122.3902, 37.6156],
          [-122.3872, 37.6143],
        ],
      },
    ],
    curatedSpots: [],
  },

  BOS: {
    code: 'BOS',
    headline: 'Terminals A, B, C, E · Free Massport Shuttles & Silver Line',
    transitTip:
      'Free Massport Shuttle Buses (Routes 11, 22, 33, 55, 66, 88) connect Terminals A, B, C, E, Rental Car Center, and MBTA Blue Line. MBTA Silver Line SL1 runs free from all terminals to South Station.',
    terminals: [
      { id: 'TA', name: 'Terminal A', shortLabel: 'Term A', subtitle: 'Delta Hub', coordinate: { latitude: 42.3646, longitude: -71.0211 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TB', name: 'Terminal B', shortLabel: 'Term B', subtitle: 'American, United, Southwest', coordinate: { latitude: 42.3623, longitude: -71.0177 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TC', name: 'Terminal C', shortLabel: 'Term C', subtitle: 'JetBlue Hub (Walkway to B & E)', coordinate: { latitude: 42.3665, longitude: -71.0169 }, delta: 0.0045, kind: 'TERMINAL' },
      { id: 'TE', name: 'Terminal E', shortLabel: 'Term E', subtitle: 'International (Walkway to C)', coordinate: { latitude: 42.3694, longitude: -71.0205 }, delta: 0.0045, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'bos-shuttle',
        name: 'Massport Free Inter-Terminal Shuttle (A, B, C, E)',
        shortLabel: 'Massport Shuttle',
        mode: 'SHUTTLE',
        color: '#38BDF8',
        frequency: 'Every 5–6 min · Free',
        securityScope: 'PRE_SECURITY',
        summary: 'Free lower-curb shuttle linking Terminals A, B, C, E, MBTA Blue Line Airport Station, and Rental Cars.',
        coordinates: [
          [-71.0211, 42.3646],
          [-71.0177, 42.3623],
          [-71.0169, 42.3665],
          [-71.0205, 42.3694],
        ],
      },
    ],
    curatedSpots: [],
  },

  LAS: {
    code: 'LAS',
    headline: 'Terminal 1 (A/B/C/D) & Terminal 3 (D/E) · Automated Trams',
    transitTip:
      'Free automated trams connect Terminal 1 & Terminal 3 to D Gates (and T1 to C Gates). Pre-security Inter-Terminal Shuttle Bus runs between T1 and T3 every 15 min.',
    terminals: [
      { id: 'T1', name: 'Terminal 1 (A, B, C)', shortLabel: 'Term 1', subtitle: 'Southwest, Delta, American, Spirit', coordinate: { latitude: 36.084, longitude: -115.1518 }, delta: 0.005, kind: 'TERMINAL' },
      { id: 'D_GATES', name: 'Concourse D Gates', shortLabel: 'D Gates', subtitle: 'Tram from T1 & T3', coordinate: { latitude: 36.0822, longitude: -115.1408 }, delta: 0.0045, kind: 'CONCOURSE' },
      { id: 'T3', name: 'Terminal 3 (E Gates)', shortLabel: 'Term 3', subtitle: 'United, Alaska, JetBlue & Intl', coordinate: { latitude: 36.0845, longitude: -115.1342 }, delta: 0.0045, kind: 'TERMINAL' },
    ],
    transitRoutes: [
      {
        id: 'las-trams',
        name: 'LAS Automated Trams (T1 ↔ D Gates ↔ T3)',
        shortLabel: 'LAS Trams',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 3 min',
        securityScope: 'POST_SECURITY',
        summary: 'Blue Line (T1 ↔ D Gates) and Red Line (T3 ↔ D Gates) automated trams connect both terminals to Concourse D.',
        coordinates: [
          [-115.1518, 36.084],
          [-115.1408, 36.0822],
          [-115.1342, 36.0845],
        ],
      },
    ],
    curatedSpots: [],
  },

  TPA: {
    code: 'TPA',
    headline: 'Main Terminal & Airsides A, C, E, F · SkyConnect & Shuttles',
    transitTip:
      'Automated monorail shuttles link Main Terminal Level 3 to Airsides A, C, E & F. SkyConnect train connects Main Terminal to Rental Car Center & Economy Parking.',
    terminals: [
      { id: 'MAIN', name: 'Main Terminal', shortLabel: 'Main Term', subtitle: 'Transfer Level 3 · SkyConnect', coordinate: { latitude: 27.9791, longitude: -82.5333 }, delta: 0.0045, levels: ['3', '2', '1'], kind: 'TERMINAL' },
      { id: 'AS_A', name: 'Airside A', shortLabel: 'Airside A', subtitle: 'United, JetBlue, Spirit', coordinate: { latitude: 27.9776, longitude: -82.5378 }, delta: 0.004, kind: 'CONCOURSE' },
      { id: 'AS_C', name: 'Airside C', shortLabel: 'Airside C', subtitle: 'Southwest Hub', coordinate: { latitude: 27.9818, longitude: -82.5376 }, delta: 0.004, kind: 'CONCOURSE' },
      { id: 'AS_E', name: 'Airside E', shortLabel: 'Airside E', subtitle: 'Delta & Air Canada', coordinate: { latitude: 27.9818, longitude: -82.5293 }, delta: 0.004, kind: 'CONCOURSE' },
      { id: 'AS_F', name: 'Airside F', shortLabel: 'Airside F', subtitle: 'American & International', coordinate: { latitude: 27.9774, longitude: -82.5292 }, delta: 0.004, kind: 'CONCOURSE' },
    ],
    transitRoutes: [
      {
        id: 'tpa-skyconnect',
        name: 'TPA SkyConnect (Main Terminal ↔ Rental Cars)',
        shortLabel: 'SkyConnect',
        mode: 'APM',
        color: '#38BDF8',
        frequency: 'Every 2 min · Free',
        securityScope: 'PRE_SECURITY',
        summary: 'Automated train linking Main Terminal to the Rental Car Center and Economy Garage.',
        coordinates: [
          [-82.5333, 27.9791],
          [-82.5333, 27.9688],
        ],
      },
    ],
    curatedSpots: [],
  },
};

export const getAirportHubLayout = (airportCode?: string): AirportHubLayout | null => {
  if (!airportCode) return null;
  return AIRPORT_HUB_LAYOUTS[airportCode.trim().toUpperCase()] || null;
};

// Filters out non-business infrastructure clutter (Defibrillators, Wall Art, Elevators,
// Bag Claim 1-32 carousels, Check-in counters, ADA spaces) so real businesses & transit shine.
const MAP_CLUTTER_REGEX =
  /\b(elevator|escalator|restroom|bathroom|toilet|map kiosk|directory\s*-|wall art|ceramics|sculpture|exhibition|displays?\b|gallery|mosaic|mural|statue|ada pick|charging station|defibrillator|aed\b|nursing|pet relief|service animal|smoking|mailbox|paging|water fountain|bottle fill|lost and found|valet parking|pick-up space|drop-off space|bag claim \d|baggage claim \d|baggage carousel|special services|sensory room|access to hyatt|curbside valet|airside \d$)/i;

const AIRLINE_COUNTER_REGEX = /\b(counter|baggage office|ticket counter)\s*$/i;

export const isAirportMapClutter = (loc: CrewLocation): boolean => {
  if (loc.airportCore || loc.source === 'crew' || loc.isCrewFavorite) {
    return false;
  }
  const name = (loc.name || '').trim();
  if (!name) return true;
  if (MAP_CLUTTER_REGEX.test(name)) return true;
  if (AIRLINE_COUNTER_REGEX.test(name)) return true;
  return false;
};

const COFFEE_RE =
  /\b(starbucks|dunkin|coffee|cafe|espresso|barn[ie']+s|peet'?s|caribou|tim horton|cinnabon|auntie anne|krispy kreme|einstein|jamba|smoothie|juice|bakery|bagel|zaza|foxtrail|fox tail|foxtail|lavazza|illy|tea|boba)\b/i;

const FOOD_RE =
  /\b(restaurant|grill|kitchen|bistro|burger|pizza|taco|bar\b|pub\b|taproom|cantina|steak|seafood|sushi|noodle|chao|panda|chick-fil-a|mcdonald|wendy|popeyes|firehouse|jersey mike|subway|chipotle|qdoba|moe'?s|panera|shake shack|chili'?s|outback|bahama breeze|cask|larder|mccoy'?s|frontera|wine bar|deli|sandwich|eats|dining|food court|macaroni|on the border|rubio|smashburger|five guys|blaze|potbelly|jimmy john|earl of sandwich|nathans|nathan'?s|villa italian|sbarro|pf chang|p\.f\. chang|wbg|world of beer|craft beer|brewery|kitchen|tavern|house of blues|sunshine diner|summer house|ora|cava|sweetgreen)\b/i;

const LOUNGE_RE =
  /\b(lounge|admirals club|sky club|united club|plaza premium|the club\b|centurion|escape lounge|uso\b|crew room|quiet room)\b/i;

const TRANSIT_RE =
  /\b(brightline|train|tram|shuttle|apm|airtrain|skytrain|skylink|plane train|mia mover|monorail|bus\b|trolley|metro|bart|dart|tri-rail|rental car|rideshare|taxi|ground transport|transit)\b/i;

const SECURITY_RE = /\b(tsa|kcm|security|checkpoint|clear\b|precheck|customs|global entry)\b/i;

export const normalizeAirportSpot = (loc: CrewLocation): CrewLocation => {
  const name = loc.name || '';

  if (SECURITY_RE.test(name)) {
    return {
      ...loc,
      airportCore: true,
      airportCoreKind: 'SECURITY',
      type: LocationType.SAFE_AREA,
    };
  }

  if (TRANSIT_RE.test(name)) {
    return {
      ...loc,
      airportCore: true,
      airportCoreKind: 'SHUTTLE',
      type: LocationType.SERVICE,
    };
  }

  if (LOUNGE_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.LOUNGE,
    };
  }

  if (COFFEE_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.COFFEE,
    };
  }

  if (FOOD_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.RESTAURANT,
    };
  }

  return loc;
};
