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

export interface AirportGroundTransportItem {
  id: string;
  category: 'RAIL' | 'BUS' | 'RIDESHARE' | 'RENTAL' | 'SHUTTLE';
  title: string;
  location: string;
  details: string;
  routes?: string[];
  coordinate?: Coordinates;
}

export interface AirportHubLayout {
  code: string;
  headline: string;
  transitTip: string;
  terminals: AirportTerminalZone[];
  transitRoutes: AirportTransitRoute[];
  groundTransport?: AirportGroundTransportItem[];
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

const makeBaggageSpot = (
  airportCode: string,
  id: string,
  name: string,
  shortLabel: string,
  latitude: number,
  longitude: number,
  address: string,
  crewTip: string,
  zone?: string,
  level?: string
): CrewLocation => ({
  id: `${airportCode.toLowerCase()}-baggage-${id}`,
  airportCode,
  name,
  shortLabel,
  type: LocationType.SERVICE,
  coordinate: { latitude, longitude },
  address,
  rating: 4.5,
  reviewCount: 38,
  isCrewFavorite: true,
  source: 'airport',
  airportCore: true,
  airportCoreKind: 'BAGGAGE',
  zone,
  level,
  crewTip,
  categoryHeadline: 'Baggage Claim',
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
    headline: 'Terminal A/B Mall, Airsides 1–4, Terminal C & Brightline',
    transitTip:
      'Terminal Link APM connects Terminal A & B to Terminal C & Brightline South every 4 min (pre-security). Airside APM trams connect A/B to Gates 1–129.',
    terminals: [
      {
        id: 'MAIN_AB',
        name: 'Terminal A & B',
        shortLabel: 'A & B',
        subtitle: 'Levels 1–4 · Orlando Mall & Main',
        coordinate: { latitude: 28.4312, longitude: -81.3078 },
        delta: 0.0044,
        levels: ['4', '3', '2', '1'],
        kind: 'TERMINAL',
      },
      {
        id: 'MAIN_C',
        name: 'Terminal C',
        shortLabel: 'Term C',
        subtitle: 'Levels 1–2 · Palm Court & Gates',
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
        frequency: 'Hourly departures · 125 mph',
        securityScope: 'REGIONAL',
        summary: 'Direct high-speed train inside MCO Train Station (South Terminal C) to West Palm Beach (2h), Boca Raton (2h 25m), Fort Lauderdale (2h 45m), Aventura & MiamiCentral (3h 30m).',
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
    groundTransport: [
      {
        id: 'mco-gt-brightline',
        category: 'RAIL',
        title: 'Brightline High-Speed Rail',
        location: 'South Terminal C · Train Station (Link APM from A/B)',
        details: 'Hourly high-speed trains directly from MCO to South Florida with free Wi-Fi & luggage racks. From Terminal A/B, ride the free Terminal Link APM from Level 3 South (4 min) straight into the station.',
        routes: ['West Palm Beach · 2h', 'Boca Raton · 2h 25m', 'Fort Lauderdale · 2h 45m', 'MiamiCentral · 3h 30m'],
        coordinate: { latitude: 28.4118, longitude: -81.3089 },
      },
      {
        id: 'mco-gt-lynx',
        category: 'BUS',
        title: 'LYNX Public Buses (Out of Airport)',
        location: 'Terminal A · Ground Level 1, Spaces A38–A41',
        details: 'Orlando regional public buses departing MCO ($2 fare). Direct lines to Downtown Orlando, International Drive, Florida Mall, SeaWorld, Disney Springs & Kissimmee/SunRail.',
        routes: ['Link 11 → Downtown', 'Link 42 → I-Drive / FL Mall', 'Link 51 → Conway', 'Link 111 → SeaWorld / Disney', 'Link 407 → Kissimmee', 'Link 436S → SR-436'],
        coordinate: { latitude: 28.43215, longitude: -81.3075 },
      },
      {
        id: 'mco-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber, Lyft & Rideshare Pickup',
        location: 'Term A & B Level 2 (Arrivals Curb) · Term C Level 2 Arrivals',
        details: 'Rideshare picks up on Arrivals Level 2 (not Ground Level 1). Follow green Ride App signs outside Baggage Claim at the ends of Terminal A/B, or Terminal C Arrivals curb.',
        routes: ['Term A · L2 Curb', 'Term B · L2 Curb', 'Term C · L2 Arrivals'],
        coordinate: { latitude: 28.43195, longitude: -81.30885 },
      },
      {
        id: 'mco-gt-rental',
        category: 'RENTAL',
        title: 'On-Airport Rental Car Center',
        location: 'Term A & B Ground Level 1 · Term C Garage C Level 4',
        details: 'Walk-to counters and garages (no shuttle needed) for Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Sixt & Thrifty. Off-site rental shuttles pick up at A11–A13 & B11–B13.',
        routes: ['Term A · L1 Counters', 'Term B · L1 Counters', 'Term C · Garage C L4'],
        coordinate: { latitude: 28.43165, longitude: -81.3078 },
      },
      {
        id: 'mco-gt-crew',
        category: 'SHUTTLE',
        title: 'Crew Hotel Vans & Employee Shuttles',
        location: 'Term A #18 · Term B #18 · Term C Space C281 (Level 1)',
        details: 'Airline crew hotel vans, employee parking shuttles, and local airport hotel shuttles pick up on Ground Transport Level 1.',
        routes: ['Crew Van · A18 / B18', 'Term C · C281', 'Employee Lot · Term B / C284'],
        coordinate: { latitude: 28.43213, longitude: -81.30868 },
      },
    ],
    curatedSpots: [
      // Transit, Rail, Public Bus, Rideshare & Rental Cars
      makeTransitSpot(
        'MCO',
        'brightline-station',
        'Brightline Orlando Airport Station',
        'Brightline Rail',
        28.4118,
        -81.3089,
        'South Terminal C · Train Station',
        'Direct high-speed rail from MCO to West Palm Beach (2h), Boca Raton, Fort Lauderdale (2h 45m), Aventura & MiamiCentral (3h 30m). Linked to A/B via free Terminal Link APM.',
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
        'Free 4-minute automated train from Main Terminal A/B to Terminal C and Brightline Station. Pre-security.',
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
        'Free 4-minute automated train from Terminal C & Brightline back to Main Terminal A/B.',
        'SHUTTLE',
        'Terminal C',
        'Level 2'
      ),
      makeTransitSpot(
        'MCO',
        'lynx-bus-hub',
        'LYNX Public Bus Hub (Links 11, 42, 51, 111, 407, 436S)',
        'LYNX Public Bus',
        28.43215,
        -81.3075,
        'Main Terminal A · Level 1, Spaces A38–A41',
        'Orlando public buses out of MCO ($2): Link 11 Downtown, Link 42 I-Drive/FL Mall, Link 51 Conway, Link 111 SeaWorld/Disney Springs, Link 407 Kissimmee/SunRail, Link 436S Semoran.',
        'SHUTTLE',
        'Main Terminal',
        'Level 1'
      ),
      makeTransitSpot(
        'MCO',
        'rideshare-ab-north',
        'Uber / Lyft Rideshare Pickup (Terminal A)',
        'Uber / Lyft (A)',
        28.43195,
        -81.30885,
        'Main Terminal A · Level 2 Arrivals Curb',
        'Rideshare pickup on Arrivals Level 2 outside Baggage Claim A (follow green Ride App signs).',
        'GROUND',
        'Main Terminal',
        'Level 2'
      ),
      makeTransitSpot(
        'MCO',
        'rideshare-ab-south',
        'Uber / Lyft Rideshare Pickup (Terminal B)',
        'Uber / Lyft (B)',
        28.43025,
        -81.30885,
        'Main Terminal B · Level 2 Arrivals Curb',
        'Rideshare pickup on Arrivals Level 2 outside Baggage Claim B (follow green Ride App signs).',
        'GROUND',
        'Main Terminal',
        'Level 2'
      ),
      makeTransitSpot(
        'MCO',
        'rideshare-term-c',
        'Uber / Lyft Rideshare Pickup (Terminal C)',
        'Uber / Lyft (C)',
        28.4114,
        -81.3125,
        'Terminal C · Level 2 Arrivals Curb',
        'Rideshare pickup directly outside Terminal C Level 2 Arrivals doors.',
        'GROUND',
        'Terminal C',
        'Level 2'
      ),
      makeTransitSpot(
        'MCO',
        'rental-cars-ab',
        'Rental Car Center (Terminal A & B)',
        'Rental Cars A/B',
        28.43165,
        -81.3078,
        'Main Terminal A & B · Ground Level 1',
        'On-site Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Sixt & Thrifty counters with direct walk-to garage.',
        'GROUND',
        'Main Terminal',
        'Level 1'
      ),
      makeTransitSpot(
        'MCO',
        'rental-cars-c',
        'Rental Car Center (Terminal C · Garage C)',
        'Rental Cars C',
        28.41105,
        -81.3129,
        'Terminal C · Level 1 / Garage C Level 4',
        'Walk to Garage C Level 4 for on-site Terminal C rental car counters & pickup.',
        'GROUND',
        'Terminal C',
        'Level 1'
      ),

      // Consolidated Baggage Claim Hubs (replaces 32 individual Bag Claim 1..32 spam pins)
      makeBaggageSpot(
        'MCO',
        'claim-a',
        'Baggage Claim A (Carousels 1–16)',
        'Baggage Claim A',
        28.43182,
        -81.30782,
        'Main Terminal A · Level 2 Arrivals',
        'Terminal A arrivals & luggage carousels 1–16. Direct escalators down to Level 1 Rental Cars & LYNX Bus, or outside to Level 2 Uber/Lyft.',
        'Main Terminal',
        'Level 2'
      ),
      makeBaggageSpot(
        'MCO',
        'claim-b',
        'Baggage Claim B (Carousels 20–32)',
        'Baggage Claim B',
        28.43055,
        -81.30782,
        'Main Terminal B · Level 2 Arrivals',
        'Terminal B arrivals & luggage carousels 20–32. Direct escalators down to Level 1 Rental Cars & Crew Shuttles (#18), or outside to Level 2 Uber/Lyft.',
        'Main Terminal',
        'Level 2'
      ),
      makeBaggageSpot(
        'MCO',
        'claim-c',
        'Baggage Claim C (Terminal C)',
        'Baggage Claim C',
        28.4119,
        -81.3128,
        'Terminal C · Level 2 Arrivals',
        'Terminal C baggage carousels with fast overhead bag delivery. Steps from Level 2 Rideshare curb and Level 1 Crew Shuttle C281.',
        'Terminal C',
        'Level 2'
      ),

      // Main Terminal Level 3 — Orlando Airport Mall Shops (restoring G–Z missing from mcoRealPlaces.json)
      makeDiningSpot('MCO', 'mall-universal', 'Universal Studios Store (Orlando Mall)', 'Universal Store', LocationType.SHOPPING, 28.4314, -81.30815, 'Main Terminal · Level 3 Orlando Mall', 'Flagship Universal Orlando shop in the Main Terminal Level 3 mall atrium.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-disney', 'Magic of Disney / EarPort (Orlando Mall)', 'Disney EarPort', LocationType.SHOPPING, 28.43095, -81.30745, 'Main Terminal · Level 3 East Hall', 'Official Walt Disney World airport store in Main Terminal Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-seaworld', 'SeaWorld Store (Orlando Mall)', 'SeaWorld Store', LocationType.SHOPPING, 28.43145, -81.30755, 'Main Terminal · Level 3 Orlando Mall', 'SeaWorld Orlando gifts & apparel in Main Terminal Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-ksc', 'Kennedy Space Center Store', 'NASA / KSC Store', LocationType.SHOPPING, 28.4309, -81.3081, 'Main Terminal · Level 3 West Hall', 'Official NASA & Kennedy Space Center merchandise store on Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-ronjon', 'Ron Jon Surf Shop (Orlando Mall)', 'Ron Jon Surf', LocationType.SHOPPING, 28.43125, -81.30845, 'Main Terminal · Level 3 West Hall', 'Florida surf apparel, flip flops, swimwear & travel gear on Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-hudson-west', 'Hudson News & Travel Essentials (West)', 'Hudson News W', LocationType.SHOPPING, 28.4313, -81.30875, 'Main Terminal · Level 3 West Atrium', 'Snacks, drinks, chargers, magazines & crew travel essentials.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-hudson-east', 'Hudson News & Books (East)', 'Hudson News E', LocationType.SHOPPING, 28.4312, -81.3069, 'Main Terminal · Level 3 East Atrium', 'Travel essentials, cold drinks, snacks & books near East Checkpoint.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-sunglass-hut', 'Sunglass Hut (Orlando Mall)', 'Sunglass Hut', LocationType.SHOPPING, 28.43152, -81.3078, 'Main Terminal · Level 3 Atrium', 'Ray-Ban, Maui Jim & pilot-favorite sunglasses in the Main Terminal mall.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-victorias-secret', "Victoria's Secret (Orlando Mall)", "Victoria's Secret", LocationType.SHOPPING, 28.43082, -81.30775, 'Main Terminal · Level 3 Atrium', 'Beauty, fragrances & travel accessories in Main Terminal Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-lush', 'LUSH Fresh Handmade Cosmetics', 'LUSH', LocationType.SHOPPING, 28.43118, -81.30812, 'Main Terminal · Level 3 Orlando Mall', 'Travel-size skincare, soaps & refreshers in the Level 3 mall.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-inmotion', 'InMotion Electronics & Tech', 'InMotion Tech', LocationType.SHOPPING, 28.43105, -81.30845, 'Main Terminal · Level 3 West Hall', 'Headphones, power banks, charging cables & travel adapters.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-johnston-murphy', 'Johnston & Murphy', 'Johnston & Murphy', LocationType.SHOPPING, 28.43138, -81.3072, 'Main Terminal · Level 3 East Hall', 'Dress shoes, leather travel bags & apparel on Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-mac', 'MAC Cosmetics (Orlando Mall)', 'MAC Cosmetics', LocationType.SHOPPING, 28.43086, -81.3074, 'Main Terminal · Level 3 East Hall', 'Cosmetics & skincare boutique in Main Terminal Level 3.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-harley', 'Harley-Davidson of Orlando', 'Harley-Davidson', LocationType.SHOPPING, 28.4316, -81.30735, 'Main Terminal · Level 3 North Mall', 'Official Orlando Harley-Davidson apparel & gifts.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-lids', 'Lids (Orlando Mall)', 'Lids', LocationType.SHOPPING, 28.431, -81.30795, 'Main Terminal · Level 3 Atrium', 'Sports caps & headwear inside the Main Terminal Level 3 mall.', 'Main Terminal', 'Level 3'),

      // Main Terminal Level 3 — Food Court & Mall Dining/Coffee (G–Z)
      makeDiningSpot('MCO', 'mall-starbucks', 'Starbucks (Main Terminal Atrium)', 'Starbucks Atrium', LocationType.COFFEE, 28.43118, -81.30775, 'Main Terminal · Level 3 Center Atrium', 'Central pre-security coffee stop in the Main Terminal Level 3 mall.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-krispy-kreme', 'Krispy Kreme Doughnuts (West Hall)', 'Krispy Kreme', LocationType.COFFEE, 28.4314, -81.3086, 'Main Terminal · Level 3 West Hall', 'Fresh doughnuts & hot coffee near West Security Checkpoint.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-panda', 'Panda Express (Main Food Court)', 'Panda Express', LocationType.RESTAURANT, 28.4311, -81.30728, 'Main Terminal · Level 3 Food Court', 'Fast Chinese bowls & entrees in the Level 3 Food Court.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-mcdonalds', "McDonald's (Main Food Court)", "McDonald's", LocationType.RESTAURANT, 28.43122, -81.30735, 'Main Terminal · Level 3 Food Court', 'Fast breakfast & burgers in the Main Terminal Level 3 Food Court.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-chilis', "Chili's Too (Main Terminal)", "Chili's Too", LocationType.RESTAURANT, 28.43132, -81.3076, 'Main Terminal · Level 3 Atrium', 'Sit-down grill, bar & takeout in the Level 3 atrium.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-macaroni', "Romano's Macaroni Grill", 'Macaroni Grill', LocationType.RESTAURANT, 28.43095, -81.30718, 'Main Terminal · Level 3 East Atrium', 'Italian sit-down dining & full bar pre-security.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-jersey-mikes', "Jersey Mike's Subs (Food Court)", "Jersey Mike's", LocationType.RESTAURANT, 28.43106, -81.30752, 'Main Terminal · Level 3 Food Court', 'Fresh hot & cold subs — great crew meal to bring onboard.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-moes', "Moe's Southwest Grill (Food Court)", "Moe's Grill", LocationType.RESTAURANT, 28.43128, -81.30712, 'Main Terminal · Level 3 Food Court', 'Burritos, bowls & quesadillas in the Main Terminal Food Court.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-sbarro', 'Sbarro Pizza (Food Court)', 'Sbarro Pizza', LocationType.RESTAURANT, 28.43116, -81.30715, 'Main Terminal · Level 3 Food Court', 'Quick pizza slices & pasta in the Level 3 Food Court.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'mall-nathans', "Nathan's Famous (Food Court)", "Nathan's", LocationType.RESTAURANT, 28.43102, -81.30738, 'Main Terminal · Level 3 Food Court', 'Quick hot dogs, fries & burgers in the Level 3 Food Court.', 'Main Terminal', 'Level 3'),
      makeDiningSpot('MCO', 'term-a-uso', 'USO Welcome Center (Terminal A)', 'USO Lounge', LocationType.LOUNGE, 28.43205, -81.3073, 'Main Terminal A · Level 1', 'Military & welcome lounge on Terminal A Ground Level.', 'Main Terminal', 'Level 1'),

      // Main Terminal Level 4 — Hyatt Regency Dining
      makeDiningSpot('MCO', 'l4-mccoys', "McCoy's Bar & Grill (Hyatt Level 4)", "McCoy's Bar", LocationType.RESTAURANT, 28.43105, -81.3069, 'Main Terminal · Level 4 Hyatt Lobby', 'Crew-favorite sushi, burgers & quiet bar inside the Hyatt Regency MCO.', 'Main Terminal', 'Level 4'),
      makeDiningSpot('MCO', 'l4-hemisphere', 'Hemisphere Restaurant (Hyatt)', 'Hemisphere', LocationType.RESTAURANT, 28.43118, -81.3066, 'Main Terminal · Level 4 / Hyatt', 'Runway-view dining inside the Hyatt Regency MCO.', 'Main Terminal', 'Level 4'),

      // Terminal C Palm Court (Level 2 — G–Z Dining, Coffee, Lounge & Shops)
      makeDiningSpot('MCO', 'tc-wine-bar-george', 'Wine Bar George (Terminal C)', 'Wine Bar George', LocationType.RESTAURANT, 28.4117, -81.3141, 'Terminal C · Level 2 Palm Court', 'Acclaimed Orlando wine bar, small plates & grab-and-go cheese boards.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-sunshine-diner', 'Sunshine Diner by Chef Art Smith', 'Sunshine Diner', LocationType.RESTAURANT, 28.41145, -81.31435, 'Terminal C · Level 2 Palm Court', 'Southern comfort breakfast, fried chicken & craft cocktails in Palm Court.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-shake-shack', 'Shake Shack (Terminal C)', 'Shake Shack', LocationType.RESTAURANT, 28.41125, -81.3139, 'Terminal C · Level 2 Palm Court', 'Burgers, chicken sandwiches & shakes in Terminal C Palm Court.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-summer-house', 'Summer House Orlando (Terminal C)', 'Summer House', LocationType.RESTAURANT, 28.41195, -81.3143, 'Terminal C · Level 2 Palm Court', 'California-inspired dining, salads & fresh-baked cookie bar.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-starbucks', 'Starbucks (Terminal C Palm Court)', 'Starbucks Term C', LocationType.COFFEE, 28.41155, -81.31385, 'Terminal C · Level 2 Palm Court', 'Main coffee stop in Terminal C post-security.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-barnies', "Barnie's Coffee & Tea Co. (Term C)", "Barnie's Coffee", LocationType.COFFEE, 28.4118, -81.31395, 'Terminal C · Level 2 Palm Court', 'Local Orlando craft coffee roaster & pastries.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-orlando-brewing', 'Orlando Brewing Bar & Bites (Term C)', 'Orlando Brewing', LocationType.RESTAURANT, 28.4121, -81.3137, 'Terminal C · Level 2 Palm Court', 'Local Florida craft beers & quick bites.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-universal', 'Universal Studios Store (Terminal C)', 'Universal (C)', LocationType.SHOPPING, 28.41165, -81.31455, 'Terminal C · Level 2 Palm Court', 'Universal Orlando & Wizarding World store in Terminal C.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-disney', 'Walt Disney World Store (Terminal C)', 'Disney Store (C)', LocationType.SHOPPING, 28.41135, -81.31455, 'Terminal C · Level 2 Palm Court', 'Disney gifts & apparel right in Terminal C Palm Court.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-sunglass-hut', 'Sunglass Hut (Terminal C)', 'Sunglass Hut C', LocationType.SHOPPING, 28.4115, -81.3142, 'Terminal C · Level 2 Palm Court', 'Eyewear & sunglasses boutique in Terminal C.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-inmotion', 'InMotion Tech (Terminal C)', 'InMotion Tech C', LocationType.SHOPPING, 28.41128, -81.31428, 'Terminal C · Level 2 Palm Court', 'Chargers, headphones & electronics in Terminal C.', 'Terminal C', 'Level 2'),
      makeDiningSpot('MCO', 'tc-plaza-premium', 'Plaza Premium Lounge (Terminal C)', 'Plaza Premium', LocationType.LOUNGE, 28.4119, -81.31465, 'Terminal C · Level 2 Palm Court', 'Two-story lounge with hot buffet, bar & quiet workspaces.', 'Terminal C', 'Level 2'),

      // Airsides 1–4 G–Z Shops, Dining, Coffee & Lounges
      makeDiningSpot('MCO', 'as1-starbucks', 'Starbucks (Gates 1–29)', 'Starbucks G1–29', LocationType.COFFEE, 28.43485, -81.3141, 'Airside 1 · Gates 1–29', 'Post-security coffee hub in Airside 1 center rotunda.', 'Airside 1', 'Gates 1-29'),
      makeDiningSpot('MCO', 'as1-mcdonalds', "McDonald's (Gates 1–29)", "McDonald's G1–29", LocationType.RESTAURANT, 28.4346, -81.31455, 'Airside 1 · Gates 1–29', 'Fast hot food & breakfast near Gates 1–29.', 'Airside 1', 'Gates 1-29'),
      makeDiningSpot('MCO', 'as1-on-the-border', 'On The Border Mexican Grill (G1–29)', 'On The Border', LocationType.RESTAURANT, 28.43495, -81.3138, 'Airside 1 · Gates 1–29', 'Tex-Mex sit-down & bar in Airside 1.', 'Airside 1', 'Gates 1-29'),
      makeDiningSpot('MCO', 'as1-hudson', 'Hudson News & Essentials (Gates 1–29)', 'Hudson G1–29', LocationType.SHOPPING, 28.43445, -81.31405, 'Airside 1 · Gates 1–29', 'Grab-and-go snacks, water & travel gear in Airside 1.', 'Airside 1', 'Gates 1-29'),
      makeDiningSpot('MCO', 'as1-the-club', 'The Club MCO (Airside 1 · Gates 1–29)', 'The Club AS1', LocationType.LOUNGE, 28.4351, -81.31435, 'Airside 1 · Near Gate 19', 'Priority Pass lounge with snacks, drinks & workstations.', 'Airside 1', 'Gates 1-29'),

      makeDiningSpot('MCO', 'as3-starbucks', 'Starbucks (Gates 30–59)', 'Starbucks G30–59', LocationType.COFFEE, 28.4269, -81.31355, 'Airside 3 · Gates 30–59', 'Post-security coffee stop in Airside 3 center hub.', 'Airside 3', 'Gates 30-59'),
      makeDiningSpot('MCO', 'as3-zaza', 'Zaza Cuban Comfort Food (G30–59)', 'Zaza Cuban', LocationType.RESTAURANT, 28.4267, -81.3139, 'Airside 3 · Gates 30–59', 'Crew-favorite Cuban coffee, empanadas & pressed sandwiches.', 'Airside 3', 'Gates 30-59'),
      makeDiningSpot('MCO', 'as3-qdoba', 'Qdoba Mexican Eats (Gates 30–59)', 'Qdoba G30–59', LocationType.RESTAURANT, 28.4271, -81.3133, 'Airside 3 · Gates 30–59', 'Burrito bowls & tacos in Airside 3.', 'Airside 3', 'Gates 30-59'),
      makeDiningSpot('MCO', 'as3-united-club', 'United Club (Airside 3 · Gate 43)', 'United Club', LocationType.LOUNGE, 28.42655, -81.3142, 'Airside 3 · Near Gate 43', 'United lounge in Airside 3.', 'Airside 3', 'Gates 30-59'),
      makeDiningSpot('MCO', 'as3-hudson', 'Hudson News & Travel (Gates 30–59)', 'Hudson G30–59', LocationType.SHOPPING, 28.42685, -81.3131, 'Airside 3 · Gates 30–59', 'Travel supplies, drinks & magazines in Airside 3.', 'Airside 3', 'Gates 30-59'),

      makeDiningSpot('MCO', 'as4-outback', 'Outback Steakhouse (Gates 70–99)', 'Outback G70–99', LocationType.RESTAURANT, 28.42715, -81.30175, 'Airside 4 · Gates 70–99', 'Full-service steakhouse & bar in Airside 4 hub.', 'Airside 4', 'Gates 70-99'),
      makeDiningSpot('MCO', 'as4-starbucks', 'Starbucks (Gates 70–99)', 'Starbucks G70–99', LocationType.COFFEE, 28.42705, -81.30115, 'Airside 4 · Gates 70–99', 'Post-security coffee stop near Delta & Intl gates.', 'Airside 4', 'Gates 70-99'),
      makeDiningSpot('MCO', 'as4-the-club', 'The Club MCO (Airside 4 · Gates 70–99)', 'The Club AS4', LocationType.LOUNGE, 28.42675, -81.3012, 'Airside 4 · Near Gate 91', 'Priority Pass lounge in Airside 4.', 'Airside 4', 'Gates 70-99'),
      makeDiningSpot('MCO', 'as4-hudson', 'Hudson News & Gifts (Gates 70–99)', 'Hudson G70–99', LocationType.SHOPPING, 28.4273, -81.30155, 'Airside 4 · Gates 70–99', 'Travel essentials & Orlando souvenirs in Airside 4.', 'Airside 4', 'Gates 70-99'),

      makeDiningSpot('MCO', 'as2-starbucks', 'Starbucks (Gates 100–129)', 'Starbucks G100+', LocationType.COFFEE, 28.43525, -81.30175, 'Airside 2 · Gates 100–129', 'Post-security coffee stop in Southwest Airside 2.', 'Airside 2', 'Gates 100-129'),
      makeDiningSpot('MCO', 'as2-wendys', "Wendy's (Gates 100–129)", "Wendy's G100+", LocationType.RESTAURANT, 28.43505, -81.3014, 'Airside 2 · Gates 100–129', 'Fast burgers, salads & breakfast in Airside 2.', 'Airside 2', 'Gates 100-129'),
      makeDiningSpot('MCO', 'as2-villa-pizza', 'Villa Italian Kitchen (Gates 100–129)', 'Villa Pizza', LocationType.RESTAURANT, 28.4354, -81.30115, 'Airside 2 · Gates 100–129', 'Quick pizza & stromboli in Airside 2.', 'Airside 2', 'Gates 100-129'),
      makeDiningSpot('MCO', 'as2-hudson', 'Hudson News (Gates 100–129)', 'Hudson G100+', LocationType.SHOPPING, 28.4351, -81.3019, 'Airside 2 · Gates 100–129', 'Drinks, snacks & travel gear near Gates 100–129.', 'Airside 2', 'Gates 100-129'),
      makeDiningSpot('MCO', 'as2-ronjon', 'Ron Jon Surf Shop (Gates 100–129)', 'Ron Jon G100+', LocationType.SHOPPING, 28.43535, -81.30205, 'Airside 2 · Gates 100–129', 'Florida surfwear & gifts post-security in Airside 2.', 'Airside 2', 'Gates 100-129'),
    ],
  },

  FLL: {
    code: 'FLL',
    headline: 'Terminals 1, 2, 3, 4 · Free Shuttle, BCT Bus & Brightline',
    transitTip:
      'Terminals 1–4 are separate buildings. Take the free Inter-Terminal Shuttle Bus on the Lower Arrivals Curb (every 10 min) between T1, T2, T3 & T4, or walk the covered airside connector between T3 & T4. Brightline, Tri-Rail & BCT Route 1 buses also pick up curbside.',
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
        summary: 'Dedicated Brightline shuttle from FLL Lower Arrivals Curb directly to Downtown Fort Lauderdale Brightline Station (Miami 30m, Boca 20m, WPB 45m, Orlando MCO 2h 45m).',
        coordinates: [
          [-80.1437, 26.0736],
          [-80.1458, 26.0762],
          [-80.1462, 26.0815],
        ],
      },
    ],
    groundTransport: [
      {
        id: 'fll-gt-rail',
        category: 'RAIL',
        title: 'Brightline & Tri-Rail Regional Trains',
        location: 'Lower Arrivals Curb · Between T1/T2 & T3/T4',
        details: 'Brightline shuttle connects FLL to Downtown Fort Lauderdale Brightline Station (high-speed rail to Miami 30m, Aventura, Boca Raton, West Palm Beach & Orlando MCO 2h 45m). Free Tri-Rail shuttle runs every 15–20 min to FLL Tri-Rail Station.',
        routes: ['Brightline → Miami / WPB / MCO', 'Tri-Rail Free Shuttle · 15 min'],
        coordinate: { latitude: 26.0739, longitude: -80.1439 },
      },
      {
        id: 'fll-gt-bus',
        category: 'BUS',
        title: 'Broward County Transit (BCT) Public Bus',
        location: 'Lower Arrivals Curb · Between T1/T2 & T3/T4',
        details: 'Public bus Route 1 departs every 15–20 min along US-1 ($2 fare) north to Downtown Fort Lauderdale / Central Terminal and south to Dania Beach, Hollywood & Aventura Mall. US-1 Breeze runs express weekdays.',
        routes: ['BCT Route 1 → Downtown FLL', 'Route 1 South → Hollywood / Aventura', 'US-1 Breeze Express'],
        coordinate: { latitude: 26.0728, longitude: -80.1421 },
      },
      {
        id: 'fll-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber, Lyft & Rideshare Pickup',
        location: 'Lower Arrivals Curb · Between T1/T2 & Between T3/T4',
        details: 'Walk outside Baggage Claim to the designated Ride App Pickup zones located between Terminal 1 & 2 (Zone A) and between Terminal 3 & 4 (Zone B).',
        routes: ['Zone A · Between T1 & T2', 'Zone B · Between T3 & T4'],
        coordinate: { latitude: 26.0713, longitude: -80.1391 },
      },
      {
        id: 'fll-gt-rental',
        category: 'RENTAL',
        title: 'Cypress Garage Rental Car Center',
        location: 'Walk from T1 Skybridge · Free Bus from T2, T3 & T4',
        details: 'All major agencies under one roof (Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Payless, Royal, Sixt, Thrifty). Direct covered skybridge from Terminal 1; free shuttle every 10 min from T2–T4.',
        routes: ['T1 Skybridge Walk', 'Free Bus from T2 / T3 / T4'],
        coordinate: { latitude: 26.0751, longitude: -80.1445 },
      },
      {
        id: 'fll-gt-shuttle',
        category: 'SHUTTLE',
        title: 'Free Inter-Terminal Shuttle & Hotel Vans',
        location: 'Lower Arrivals Curb at Terminals 1, 2, 3 & 4',
        details: 'Free blue/white airport shuttle loops all 4 terminals + Rental Car Center every 10 min 24/7. Crew & hotel vans pick up curbside in the Ground Transport lanes.',
        routes: ['T1–T4 Loop · Every 10 min', 'T3 ↔ T4 Indoor Airside Walk'],
        coordinate: { latitude: 26.0709, longitude: -80.1379 },
      },
    ],
    curatedSpots: [
      makeTransitSpot('FLL', 'shuttle-t1', 'Inter-Terminal Shuttle & Brightline Pickup (T1)', 'T1 Shuttle & Brightline', 26.0739, -80.1439, 'Terminal 1 · Lower Arrivals Curb', 'Free T1–T4 terminal bus every 10 min + Brightline Connector & Tri-Rail shuttles. Skybridge leads straight to Rental Car Center.', 'SHUTTLE', 'T1', 'Level 1'),
      makeTransitSpot('FLL', 'shuttle-t2', 'Inter-Terminal Shuttle Stop (Terminal 2)', 'T2 Shuttle Bus', 26.0722, -80.1406, 'Terminal 2 · Lower Arrivals Curb', 'Free bus connecting T2 to T1, T3, T4 and the Rental Car Center every 10 minutes.', 'SHUTTLE', 'T2', 'Level 1'),
      makeTransitSpot('FLL', 'shuttle-t3', 'Inter-Terminal Shuttle & Tri-Rail Stop (T3)', 'T3 Shuttle & Tri-Rail', 26.0709, -80.1379, 'Terminal 3 · Lower Arrivals Curb', 'Free inter-terminal shuttle to T1/T2/T4 plus free Tri-Rail shuttle. Indoor post-security walkway links T3 to T4.', 'SHUTTLE', 'T3', 'Level 1'),
      makeTransitSpot('FLL', 'shuttle-t4', 'Inter-Terminal Shuttle & Brightline Stop (T4)', 'T4 Shuttle & Brightline', 26.0698, -80.1351, 'Terminal 4 · Lower Arrivals Curb', 'Free shuttle bus to T1, T2, T3 & Rental Car Center. Also connects to Brightline & Tri-Rail shuttles.', 'SHUTTLE', 'T4', 'Level 1'),
      makeTransitSpot('FLL', 'bct-bus-1', 'BCT Public Bus Route 1 Stop (US-1 / Downtown)', 'Public Bus Rt 1', 26.0728, -80.1421, 'Lower Arrivals Curb · Between T1 & T2', 'Broward County Transit Route 1 ($2) every 15–20 min to Downtown FLL, Hollywood & Aventura.', 'SHUTTLE', 'T1', 'Level 1'),
      makeTransitSpot('FLL', 'rideshare-t3-t4', 'Uber / Lyft Rideshare Zone (T3 & T4)', 'Uber / Lyft T3–T4', 26.0702, -80.1363, 'Lower Arrivals Curb · Between T3 & T4', 'Designated Rideshare pickup outside Terminal 3 & 4 Baggage Claim.', 'GROUND', 'T3', 'Level 1'),
      makeTransitSpot('FLL', 'rcc-hub', 'FLL Rental Car Center & Crew Shuttles', 'Rental Cars / Shuttles', 26.0751, -80.1445, 'Cypress Garage / Rental Car Center', 'Direct skybridge from Terminal 1; free bus from T2, T3 & T4. Hotel & crew van pickups on Ground Level.', 'GROUND', 'RCC', 'Level 1'),
      makeBaggageSpot('FLL', 'baggage-t1', 'Baggage Claim (Terminal 1)', 'Baggage T1', 26.0737, -80.1436, 'Terminal 1 · Level 1 Arrivals', 'Terminal 1 luggage carousels right across from the Rental Car Skybridge & Rideshare Zone A.', 'T1', 'Level 1'),
      makeBaggageSpot('FLL', 'baggage-t3', 'Baggage Claim (Terminal 3)', 'Baggage T3', 26.0707, -80.1377, 'Terminal 3 · Level 1 Arrivals', 'Terminal 3 arrivals baggage claim steps from Inter-Terminal Bus & Rideshare Zone B.', 'T3', 'Level 1'),
      makeDiningSpot('FLL', 't1-shula-burger', 'Shula Burger (FLL Terminal 1)', 'Shula Burger', LocationType.RESTAURANT, 26.0734, -80.1443, 'Terminal 1 · Concourse B', 'Popular crew burger stop right past Terminal 1 security.', 'T1', 'Level 2'),
      makeDiningSpot('FLL', 't1-chilis', "Chili's Too (FLL Terminal 1)", "Chili's T1", LocationType.RESTAURANT, 26.0733, -80.1434, 'Terminal 1 · Concourse C', 'Sit-down meals, takeout & bar in Terminal 1 Concourse C.', 'T1', 'Level 2'),
      makeDiningSpot('FLL', 't1-starbucks', 'Starbucks (FLL Terminal 1)', 'Starbucks T1', LocationType.COFFEE, 26.0737, -80.1432, 'Terminal 1 · Concourse C', 'Fast coffee reset near Concourse B/C gates.', 'T1', 'Level 2'),
      makeDiningSpot('FLL', 't1-united-club', 'United Club (FLL Terminal 1)', 'United Club', LocationType.LOUNGE, 26.0731, -80.143, 'Terminal 1 · Concourse C', 'United lounge near Gate C1.', 'T1', 'Level 2'),
      makeDiningSpot('FLL', 't1-hudson', 'Hudson News & Travel (FLL T1)', 'Hudson T1', LocationType.SHOPPING, 26.0735, -80.1439, 'Terminal 1 · Concourse B/C', 'Snacks, drinks & travel supplies in Terminal 1.', 'T1', 'Level 2'),
      makeDiningSpot('FLL', 't2-dunkin', "Dunkin' (FLL Terminal 2)", "Dunkin' T2", LocationType.COFFEE, 26.0717, -80.1402, 'Terminal 2 · Concourse D', 'Quick coffee & breakfast stop in Delta Terminal 2.', 'T2', 'Level 2'),
      makeDiningSpot('FLL', 't2-torn-basil', 'Torn Basil Pasta & Pizza (FLL T2)', 'Torn Basil T2', LocationType.RESTAURANT, 26.0718, -80.1409, 'Terminal 2 · Concourse D', 'Fresh salads, flatbreads & pasta post-security in T2.', 'T2', 'Level 2'),
      makeDiningSpot('FLL', 't2-delta-sky-club', 'Delta Sky Club (FLL Terminal 2)', 'Delta Sky Club', LocationType.LOUNGE, 26.0715, -80.1407, 'Terminal 2 · Concourse D', 'Main lounge in Terminal 2 near Gate D3.', 'T2', 'Level 2'),
      makeDiningSpot('FLL', 't3-roccos-tacos', "Rocco's Tacos & Tequila Bar (FLL T3)", "Rocco's Tacos", LocationType.RESTAURANT, 26.0704, -80.1373, 'Terminal 3 · Concourse E/F', 'Great sit-down Mexican food & bar between Concourse E and F.', 'T3', 'Level 2'),
      makeDiningSpot('FLL', 't3-flash-fire', 'Flash Fire Pizza (FLL Terminal 3)', 'Flash Fire T3', LocationType.RESTAURANT, 26.0705, -80.137, 'Terminal 3 · Concourse E', 'Fast wood-fired personal pizzas in Terminal 3.', 'T3', 'Level 2'),
      makeDiningSpot('FLL', 't3-dunkin', "Dunkin' (FLL Terminal 3)", "Dunkin' T3", LocationType.COFFEE, 26.0707, -80.1381, 'Terminal 3 · Concourse F', 'Coffee & quick grab-and-go in JetBlue/AA Terminal 3.', 'T3', 'Level 2'),
      makeDiningSpot('FLL', 't3-escape-lounge', 'Escape Lounge (FLL Terminal 3)', 'Escape Lounge', LocationType.LOUNGE, 26.0703, -80.1378, 'Terminal 3 · Concourse E/F', 'Centurion Studio partner lounge between E & F gates.', 'T3', 'Level 2'),
      makeDiningSpot('FLL', 't3-hudson', 'Hudson News & Beach Market (FLL T3)', 'Hudson T3', LocationType.SHOPPING, 26.0708, -80.1374, 'Terminal 3 · Concourse E/F', 'Snacks, chargers, books & Florida gifts in Terminal 3.', 'T3', 'Level 2'),
      makeDiningSpot('FLL', 't4-burgerfi', 'BurgerFi (FLL Terminal 4)', 'BurgerFi T4', LocationType.RESTAURANT, 26.0692, -80.1345, 'Terminal 4 · Concourse G', 'Fresh burgers & fries inside Concourse G.', 'T4', 'Level 2'),
      makeDiningSpot('FLL', 't4-starbucks', 'Starbucks (FLL Terminal 4)', 'Starbucks T4', LocationType.COFFEE, 26.0695, -80.1353, 'Terminal 4 · Concourse G', 'Coffee reset near Concourse G gates and T3 walkway.', 'T4', 'Level 2'),
      makeDiningSpot('FLL', 't4-duty-free', '3Sixty Duty Free & Shops (FLL T4)', 'Duty Free T4', LocationType.SHOPPING, 26.0693, -80.1349, 'Terminal 4 · Concourse G', 'Duty-free retail & travel essentials in Concourse G.', 'T4', 'Level 2'),
    ],
  },

  JFK: {
    code: 'JFK',
    headline: 'Terminals 1, 4, 5, 7, 8 · AirTrain JFK, LIRR & Subway',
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
    groundTransport: [
      {
        id: 'jfk-gt-rail',
        category: 'RAIL',
        title: 'AirTrain → LIRR & NYC Subway',
        location: 'AirTrain Station at Every Terminal',
        details: 'Ride AirTrain to Jamaica Station for LIRR (20 min to Penn Station / Grand Central) and E/J/Z Subways, or to Howard Beach for the A Train to Brooklyn & Lower Manhattan.',
        routes: ['LIRR → Manhattan 20m', 'Subway E / J / Z (Jamaica)', 'Subway A (Howard Beach)'],
        coordinate: { latitude: 40.6437, longitude: -73.7795 },
      },
      {
        id: 'jfk-gt-bus',
        category: 'BUS',
        title: 'MTA Public Buses (Queens & Brooklyn)',
        location: 'Terminal 5 Bus Stop & Federal Circle',
        details: 'Direct MTA buses leave JFK without paying AirTrain exit fare: Q10 (Kew Gardens / Lefferts Blvd), Q3 (Jamaica), and B15 (Brooklyn / New Lots Ave).',
        routes: ['Q10 → Kew Gardens / A Train', 'Q3 → Jamaica', 'B15 → Brooklyn'],
        coordinate: { latitude: 40.646, longitude: -73.7745 },
      },
      {
        id: 'jfk-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber, Lyft & Rideshare Pickup',
        location: 'Arrivals Curb (T1/T4/T8) · Ride App Lot (T5/T7)',
        details: 'During peak hours, T4 & T5/T7 rideshare pickups shift to the Howard Beach / Lot 66 Ride App lot via free AirTrain or shuttle — check your app before exiting.',
        routes: ['Arrivals Curb (Off-Peak)', 'Ride App Lot (Peak T4/T5/T7)'],
      },
      {
        id: 'jfk-gt-rental',
        category: 'RENTAL',
        title: 'Federal Circle Rental Car Center',
        location: 'Free AirTrain to Federal Circle Station',
        details: 'All major rental agencies (Alamo, Avis, Budget, Dollar, Enterprise, Hertz, National, Sixt) and most hotel crew shuttles operate from Federal Circle.',
        routes: ['AirTrain → Federal Circle (Free)'],
        coordinate: { latitude: 40.6586, longitude: -73.807 },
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
    groundTransport: [
      {
        id: 'mia-gt-rail',
        category: 'RAIL',
        title: 'Metrorail Orange Line, Tri-Rail & Brightline',
        location: 'Miami Intermodal Center (via free Level 3 MIA Mover)',
        details: 'Orange Line Metrorail runs every 15 min to Brickell & Government Center (1 block from Brightline MiamiCentral for trains to FLL, WPB & MCO). Tri-Rail runs north to FLL & Palm Beach.',
        routes: ['Metrorail Orange → Downtown / Brightline', 'Tri-Rail → FLL / WPB'],
        coordinate: { latitude: 25.7959, longitude: -80.2643 },
      },
      {
        id: 'mia-gt-bus',
        category: 'BUS',
        title: 'Miami-Dade Metrobus (Route 150 Beach Express)',
        location: 'Miami Intermodal Center · Level 1 Bus Plaza',
        details: 'Route 150 Miami Beach Airport Express runs every 30 min straight to South Beach ($2.25). Routes 7, 37, 42, 57 & 238 connect across Miami.',
        routes: ['Route 150 → Miami Beach', 'Route 37 → Coral Gables', 'Route 7 → Downtown'],
        coordinate: { latitude: 25.7959, longitude: -80.2643 },
      },
      {
        id: 'mia-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber & Lyft Rideshare Pickup',
        location: 'Arrivals Level 1 · Middle Median (Doors 1, 2, 3, 4, 5, 7, 15, 20, 23)',
        details: 'Cross the first lane outside Arrivals Level 1 to the numbered center median pickup pillars.',
        routes: ['North D · Doors 1–5', 'Central · Doors 7–15', 'South · Doors 20–23'],
      },
      {
        id: 'mia-gt-rental',
        category: 'RENTAL',
        title: 'MIA Rental Car Center (RCC)',
        location: 'Level 3 MIA Mover Train (Free · 3 min ride)',
        details: 'Take the free MIA Mover from Level 3 between Dolphin & Flamingo Garages directly into the multi-level Rental Car Center.',
        routes: ['MIA Mover L3 → RCC (Free)'],
        coordinate: { latitude: 25.7959, longitude: -80.2643 },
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
    groundTransport: [
      {
        id: 'atl-gt-marta',
        category: 'RAIL',
        title: 'MARTA Rail (Red & Gold Lines)',
        location: 'Domestic Terminal · West End (Between North & South Baggage)',
        details: 'Fastest way into Atlanta ($2.50): 17 min to Downtown (Five Points), 22 min to Midtown, 30 min to Buckhead. Free shuttle from Intl Terminal F to Domestic MARTA.',
        routes: ['Red Line → Midtown / Buckhead', 'Gold Line → Downtown / Doraville'],
        coordinate: { latitude: 33.6407, longitude: -84.4462 },
      },
      {
        id: 'atl-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber & Lyft Rideshare Pickup',
        location: 'Domestic North Economy Lot · Intl Terminal Arrivals Curb',
        details: 'At Domestic Terminal, follow Rideshare signs past North Baggage Claim via lower escalator to North Economy Parking Lot. Intl Terminal picks up curbside.',
        routes: ['Domestic · North Economy Lot', 'Intl Term F · Arrivals Curb'],
      },
      {
        id: 'atl-gt-rental',
        category: 'RENTAL',
        title: 'Rental Car Center (via ATL SkyTrain)',
        location: 'West of Domestic Terminal · Free SkyTrain (5 min)',
        details: 'Walk outside West Curb past MARTA to board the free elevated SkyTrain directly to Gateway Hotels & Rental Car Center.',
        routes: ['ATL SkyTrain · Every 3 min'],
        coordinate: { latitude: 33.642, longitude: -84.4628 },
      },
    ],
    curatedSpots: [
      makeTransitSpot('ATL', 'plane-train-t', 'Plane Train & MARTA Station (Domestic)', 'Plane Train / MARTA', 33.6407, -84.4462, 'Domestic Terminal West', 'Direct MARTA rail to Downtown/Midtown Atlanta + Plane Train to Concourses A–F.', 'SHUTTLE', 'DOM_T', 'Level 1'),
    ],
  },

  DFW: {
    code: 'DFW',
    headline: 'Terminals A, B, C, D, E · Skylink, DART & TEXRail',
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
    groundTransport: [
      {
        id: 'dfw-gt-rail',
        category: 'RAIL',
        title: 'DART Orange Line & TEXRail Commuter Trains',
        location: 'Term A Lower A10 (DART) · Term B Lower B30 (TEXRail)',
        details: 'DART Orange Line runs direct to Irving & Downtown Dallas (~50 min). TEXRail runs west to Grapevine & Downtown Fort Worth (~50 min).',
        routes: ['DART Orange → Dallas (Term A)', 'TEXRail → Fort Worth (Term B)'],
        coordinate: { latitude: 32.9073, longitude: -97.0365 },
      },
      {
        id: 'dfw-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber & Lyft Rideshare Pickup',
        location: 'Upper Level Departures Curb at All Terminals (A–E)',
        details: 'Unlike most airports, DFW Rideshare picks up on the UPPER Level curb outside your terminal.',
        routes: ['Upper Curb · All Terminals A–E'],
      },
      {
        id: 'dfw-gt-rental',
        category: 'RENTAL',
        title: 'Rental Car Center (24/7 Free Shuttle)',
        location: 'Lower Level Curb · All Terminals',
        details: 'Free blue Rental Car Shuttle buses run every 5–10 min from Lower Level of every terminal to the consolidated South Rental Car Center (10 min ride).',
        routes: ['Rental Car Shuttle · Every 5–10 min'],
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
    groundTransport: [
      {
        id: 'ord-gt-rail',
        category: 'RAIL',
        title: 'CTA Blue Line (24/7) & Metra',
        location: 'Lower Level Concourse · Between T1, T2 & T3',
        details: 'CTA Blue Line runs 24/7 straight to Downtown Chicago Loop (~45 min, $5). Metra North Central Service connects via the ATS Multi-Modal Facility.',
        routes: ['CTA Blue Line → Chicago Loop 45m', 'Metra NCS → Multi-Modal Facility'],
        coordinate: { latitude: 41.9776, longitude: -87.9042 },
      },
      {
        id: 'ord-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber & Lyft Rideshare Pickup',
        location: 'Terminal 2 Upper Departures (Zones A–D) · T5 Arrivals',
        details: 'All T1, T2 & T3 domestic Rideshare pickups are consolidated on Terminal 2 Upper Departures Level (color-coded Zones A–D).',
        routes: ['Domestic · Term 2 Upper (A–D)', 'Intl · Term 5 Lower Curb'],
      },
      {
        id: 'ord-gt-rental',
        category: 'RENTAL',
        title: 'Multi-Modal Rental Car Facility (via ATS)',
        location: 'Free 24/7 ATS Train from All Terminals',
        details: 'Board the elevated ATS Train to the Multi-Modal Facility for all rental car counters and regional Pace buses (Routes 250 / 330).',
        routes: ['ATS Train → Rental Cars & Pace Bus'],
      },
    ],
    curatedSpots: [
      makeTransitSpot('ORD', 'cta-blue', 'CTA Blue Line Train Station', 'CTA Blue Line', 41.9776, -87.9042, 'Lower Level · Between T1, T2 & T3', '24/7 rail straight to Downtown Chicago Loop (~45 min).', 'SHUTTLE', 'T2', 'Level 1'),
    ],
  },

  LAX: {
    code: 'LAX',
    headline: 'Terminals 1–8 & Tom Bradley Intl · Shuttles & FlyAway Bus',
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
    groundTransport: [
      {
        id: 'lax-gt-rideshare',
        category: 'RIDESHARE',
        title: 'LAX-it Rideshare & Taxi Lot',
        location: 'East of Terminal 1 · Free Green LAX-it Shuttle from T1–T8',
        details: 'Standard Uber/Lyft/Taxis do NOT pick up curbside. Take the free green LAX-it shuttle (Lower Level Inner Curb, every 5 min) or walk 5 min from Terminal 1/7.',
        routes: ['Green LAX-it Shuttle · 5 min', '5-min Walk from T1 / T7'],
        coordinate: { latitude: 33.9462, longitude: -118.3976 },
      },
      {
        id: 'lax-gt-bus',
        category: 'BUS',
        title: 'LAX FlyAway Bus & Metro Rail Shuttle',
        location: 'Lower Level Arrivals · Blue FlyAway & Pink Metro Pillars',
        details: 'Nonstop FlyAway coaches run every 30 min to Union Station & Van Nuys ($9.75). Free Metro Connector shuttle links to LA Metro C & K Lines + City Bus Center.',
        routes: ['FlyAway → Union Station', 'FlyAway → Van Nuys', 'Free Metro C/K Line Shuttle'],
      },
      {
        id: 'lax-gt-rental',
        category: 'RENTAL',
        title: 'Rental Car Shuttles',
        location: 'Lower Arrivals · Purple Rental Car Pillars',
        details: 'Free agency shuttles pick up under the Purple signs on the Lower Arrivals outer island for all off-site rental car lots.',
        routes: ['Purple Rental Car Pillars · L1'],
      },
    ],
    curatedSpots: [
      makeTransitSpot('LAX', 'lax-it', 'LAX-it Rideshare & Taxi Lot (Shuttle)', 'LAX-it Rideshare', 33.9462, -118.3976, 'East of Terminal 1', 'Take the free green LAX-it shuttle from any terminal (or 5 min walk from T1) for Uber, Lyft & Taxis.', 'SHUTTLE', 'T1_3', 'Level 1'),
    ],
  },

  EWR: {
    code: 'EWR',
    headline: 'Terminals A, B, C · AirTrain Newark & NJ Transit',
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
    groundTransport: [
      {
        id: 'ewr-gt-rail',
        category: 'RAIL',
        title: 'NJ Transit & Amtrak (NYC Penn Station)',
        location: 'AirTrain Newark → Rail Link Station',
        details: 'Ride AirTrain to Newark Airport Rail Station for NJ Transit trains directly to New York Penn Station (~28 min) and Amtrak Northeast Corridor.',
        routes: ['NJ Transit → NYC Penn 28m', 'Amtrak Northeast Corridor'],
      },
      {
        id: 'ewr-gt-bus',
        category: 'BUS',
        title: 'NJ Transit Buses & Newark Airport Express',
        location: 'Arrivals Curb · Terminals A, B & C',
        details: 'NJ Transit Bus 62 runs to Newark Penn Station (PATH train to WTC/NYC). Coach USA Express runs direct to Port Authority, Bryant Park & Grand Central.',
        routes: ['Bus 62 → Newark Penn / PATH', 'Airport Express → Midtown NYC'],
      },
      {
        id: 'ewr-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber & Lyft Rideshare + Rental Cars',
        location: 'Arrivals Curb (Term A/B/C) · Rental Cars at Garage A & Station P3',
        details: 'Rideshare picks up outside Arrivals Level at numbered doors. New Terminal A has an attached Rental Car Garage; T-B/C connect via AirTrain Station P3.',
        routes: ['Arrivals Curb Rideshare', 'Rental Cars · Term A / P3'],
      },
    ],
    curatedSpots: [],
  },

  DEN: {
    code: 'DEN',
    headline: 'Jeppesen Terminal & Concourses A, B, C · AGTS & RTD A-Line',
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
    groundTransport: [
      {
        id: 'den-gt-rail',
        category: 'RAIL',
        title: 'RTD A-Line Train & SkyRide Buses',
        location: 'Denver Airport Transit Center · South End Level 1',
        details: 'RTD A-Line train departs every 15 min straight to Downtown Denver Union Station (37 min, $10 day pass). SkyRide buses (AB1 Boulder, AT Tech Center, 104L) depart next door.',
        routes: ['RTD A-Line → Union Station 37m', 'Bus AB1 → Boulder', 'Bus AT → Tech Center'],
        coordinate: { latitude: 39.8473, longitude: -104.6738 },
      },
      {
        id: 'den-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber/Lyft & Rental Car Shuttles',
        location: 'Level 5 · Island 5 (Rideshare) & Island 4 (Rental Cars)',
        details: 'Exit East or West Baggage Claim (Level 5): Island 5 is Rideshare pickup; Island 4 is free shuttles to all rental car agencies.',
        routes: ['Rideshare · Level 5 Island 5', 'Rental Cars · Level 5 Island 4'],
      },
    ],
    curatedSpots: [
      makeTransitSpot('DEN', 'rtd-a-line', 'RTD A-Line Rail Station (Downtown Denver)', 'RTD A-Line Train', 39.8473, -104.6738, 'South Transit Center · Level 1', 'Direct commuter rail from DEN to Denver Union Station every 15 min (~37 min ride).', 'SHUTTLE', 'MAIN', 'Level 1'),
    ],
  },

  SEA: {
    code: 'SEA',
    headline: 'Main Terminal, North & South Satellites · SEA Train & Link Rail',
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
    groundTransport: [
      {
        id: 'sea-gt-rail',
        category: 'RAIL',
        title: 'Sound Transit Link Light Rail (1 Line)',
        location: '4th Floor Parking Garage Skybridge (~7 min covered walk)',
        details: 'Direct light rail every 8–10 min to Downtown Seattle (~38 min, $3), Capitol Hill & UW. King County Metro buses (A Line RapidRide & Route 156) stop along International Blvd.',
        routes: ['1 Line → Downtown Seattle 38m', 'RapidRide A Line (Bus)'],
        coordinate: { latitude: 47.4445, longitude: -122.297 },
      },
      {
        id: 'sea-gt-ground',
        category: 'RIDESHARE',
        title: 'Uber/Lyft & Rental Car Facility',
        location: '3rd Floor Parking Garage (Rideshare) · Free Rental Shuttle (Baggage Doors)',
        details: 'Walk across Skybridge to 3rd Floor Garage for Rideshare. Free 24/7 Rental Car shuttles depart outside North & South Baggage Claim.',
        routes: ['Rideshare · Garage Floor 3', 'Rental Shuttle · Baggage Curb'],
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
    groundTransport: [
      {
        id: 'iah-gt-bus',
        category: 'BUS',
        title: 'METRO Bus 102 (Downtown Houston)',
        location: 'Terminal C · South Arrivals Curb',
        details: 'Houston METRO Route 102 Bush IAH Express runs every 15–30 min direct to Downtown Houston ($1.25).',
        routes: ['METRO 102 → Downtown Houston'],
      },
      {
        id: 'iah-gt-ground',
        category: 'RIDESHARE',
        title: 'Uber/Lyft & Consolidated Rental Car Center',
        location: 'Arrivals Curb (All Terminals) · Free Rental Bus Every 5 min',
        details: 'Rideshare picks up outside Arrivals at designated zones (A, B, C, E). Free white/blue buses run every 5 min to the Consolidated Rental Car Center (5 min ride).',
        routes: ['Rideshare · Arrivals Curb', 'Rental Car Bus · Every 5 min'],
      },
    ],
    curatedSpots: [],
  },

  PHX: {
    code: 'PHX',
    headline: 'Terminal 3 & Terminal 4 · PHX Sky Train & Valley Metro',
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
    groundTransport: [
      {
        id: 'phx-gt-rail',
        category: 'RAIL',
        title: 'PHX Sky Train → Valley Metro Rail & Rental Cars',
        location: 'Free 24/7 PHX Sky Train from T3 & T4',
        details: 'Ride Sky Train east to 44th St Station for Valley Metro Light Rail (Downtown Phoenix, Tempe, Mesa) & Buses 1/44. Ride Sky Train west directly into the Rental Car Center.',
        routes: ['Valley Metro Rail → Tempe / Downtown', 'Sky Train West → Rental Cars'],
      },
      {
        id: 'phx-gt-rideshare',
        category: 'RIDESHARE',
        title: 'Uber & Lyft Rideshare Pickup',
        location: 'T3 Outer Curb (North/South) · T4 Level 1 Outer Curb',
        details: 'Pick up at numbered Ride App zones outside Baggage Claim Level 1, or take the Sky Train to 44th St Station for lower surge fares.',
        routes: ['Term 3 & 4 · Level 1 Outer Curb', '44th St Station (No Airport Surge)'],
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
    groundTransport: [
      {
        id: 'sfo-gt-bart',
        category: 'RAIL',
        title: 'BART Rail & SamTrans Public Buses',
        location: 'International Terminal Level 3 (via AirTrain) · Courtyard G Buses',
        details: 'BART Yellow/Red lines reach Downtown San Francisco in ~30 min & transfer to Caltrain at Millbrae. SamTrans Routes 292 & 398 serve SF & Peninsula.',
        routes: ['BART → Downtown SF 30m', 'BART → Millbrae Caltrain', 'SamTrans Bus 292 / 398'],
      },
      {
        id: 'sfo-gt-ground',
        category: 'RIDESHARE',
        title: 'Uber/Lyft & Rental Car Center (AirTrain Blue)',
        location: 'Domestic Garage Level 5 (Rideshare) · AirTrain Blue Line (Rental Cars)',
        details: 'Domestic Rideshare picks up on Level 5 of the Domestic Parking Garage (Intl picks up curbside). Board AirTrain Blue Line directly to the Rental Car Center.',
        routes: ['Rideshare · Domestic Garage L5', 'AirTrain Blue → Rental Cars'],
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
    groundTransport: [
      {
        id: 'bos-gt-transit',
        category: 'BUS',
        title: 'FREE Silver Line SL1, MBTA Blue Line & Logan Express',
        location: 'Lower Arrivals Curb at All Terminals',
        details: 'MBTA Silver Line SL1 is 100% FREE from Logan to South Station (Amtrak/Red Line). Free Massport Shuttles 22/33/55 link to MBTA Blue Line; Logan Express serves Back Bay & suburbs.',
        routes: ['SL1 → South Station (FREE)', 'Shuttle 22/33 → Blue Line', 'Logan Express → Back Bay'],
      },
      {
        id: 'bos-gt-ground',
        category: 'RIDESHARE',
        title: 'Central Garage Rideshare & Rental Car Center',
        location: 'Central Parking Garage (Rideshare) · Free Rental Shuttle (Curbside)',
        details: 'Walk via indoor skybridges to the Central Parking Garage for Uber/Lyft pickup. Free blue Massport Rental Car buses run every 5 min from Lower Level.',
        routes: ['Rideshare · Central Garage', 'Rental Car Shuttle · Every 5 min'],
      },
    ],
    curatedSpots: [],
  },

  LAS: {
    code: 'LAS',
    headline: 'Terminal 1 (A/B/C/D) & Terminal 3 (D/E) · Trams & Strip Bus',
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
    groundTransport: [
      {
        id: 'las-gt-bus',
        category: 'BUS',
        title: 'RTC Public Buses (Strip & Downtown)',
        location: 'Terminal 1 Level Zero · Terminal 3 Level 2 Curb',
        details: 'RTC Route CX (Centennial Express) runs direct to The Strip & Fremont St Downtown ($2). Route 108 & 109 serve Paradise Rd & South Strip Transfer Terminal.',
        routes: ['CX Express → Strip & Downtown', 'Route 108 → Paradise Rd', 'Route 109 → Maryland Pkwy'],
      },
      {
        id: 'las-gt-ground',
        category: 'RIDESHARE',
        title: 'Uber/Lyft Garages & Rental Car Shuttle',
        location: 'T1 Parking Garage L2 · T3 Valet Garage · Free Rental Shuttle (L1)',
        details: 'Follow Ride Share signs into T1 Parking Garage Level 2M or T3 Valet level. Free white/blue Rental Car Center buses depart Level 1 every 5 min.',
        routes: ['Rideshare · T1 Garage L2M / T3', 'Rental Car Center Bus · 5 min'],
      },
    ],
    curatedSpots: [],
  },

  TPA: {
    code: 'TPA',
    headline: 'Main Terminal & Airsides A, C, E, F · SkyConnect & HART Bus',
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
    groundTransport: [
      {
        id: 'tpa-gt-bus',
        category: 'BUS',
        title: 'HART & PSTA Public Buses',
        location: 'Rental Car Center Bus Bay (via Free SkyConnect Train)',
        details: 'Take SkyConnect to the Rental Car Center for HART Route 10/30 (Downtown Tampa, $2) and PSTA Route 300X Express (St. Petersburg/Clearwater).',
        routes: ['HART 10 / 30 → Downtown Tampa', 'PSTA 300X → Pinellas / St. Pete'],
      },
      {
        id: 'tpa-gt-ground',
        category: 'RIDESHARE',
        title: 'Uber/Lyft Curbside & SkyConnect Rental Cars',
        location: 'Red & Blue Baggage Claim Curbs · SkyConnect to RCC',
        details: 'Rideshare picks up directly outside Red and Blue Baggage Claim curbs. Take the 5-min SkyConnect train for all on-site rental cars.',
        routes: ['Rideshare · Red / Blue Curb', 'SkyConnect → Rental Car Center'],
      },
    ],
    curatedSpots: [],
  },
};

export const getAirportHubLayout = (airportCode?: string): AirportHubLayout | null => {
  if (!airportCode) return null;
  return AIRPORT_HUB_LAYOUTS[airportCode.trim().toUpperCase()] || null;
};

// Always filter out visual spam & non-actionable hardware (fire extinguishers, AEDs, wall/floor art,
// ceramic displays, charging station spam, individual Bag Claim 1-32 carousels, Class III bus bays,
// and generic airline counters) — even if legacy JSON datasets marked them airport_core=true.
// NOTE: Elevators, Escalators, Stairs, and consolidated Baggage Claim A/B/C are intentionally KEPT!
const HARD_CLUTTER_REGEX =
  /\b(fire extinguisher|extinguisher cabinet|defibrillator|aed\b|directory\s*-|map kiosk|(wall|floor)\s+art|ceramics?\s+display|arts and culture displays?|community exhibitions?|sculpture|exhibition|gallery|mosaic|mural|statue|ada pick-?up|charg(ing|er)\s*(station|point|dock)?|device charging|usb.*charging|ev charging|restroom|bathroom|toilet|nursing|lactation|pet relief|service animal|smoking|mailbox|fed\s*ex drop|paging|water fountain|bottle fill|lost and found|valet parking|pick-up space|drop-off space|class iii bus|bag truck|bag(?:gage)? claim \d+[a-z]?|baggage carousel|baggage office|baggage desk|special services|sensory room|access to hyatt|curbside valet|airside \d$|continental ballroom|e-pass pick-up|express pick-up|carnival pier transfer|customer service|airport directory location|\(via virgin\))\b|^(entry\/exit|exit|entry)$/i;

const AIRLINE_COUNTER_REGEX = /\b(counter|baggage office|ticket counter|curbside)\s*$/i;

const UTILITY_NAV_RE = /\b(elevator|escalator|stairs?|stairwell|staircase)\b/i;

export const isUtilityNavigationSpot = (loc: CrewLocation): boolean =>
  UTILITY_NAV_RE.test(loc.name || '');

export const isAirportMapClutter = (loc: CrewLocation): boolean => {
  // Only user-created custom crew markers bypass hard clutter rules; legacy JSON rows
  // sometimes carry stale airport_core/crew_favorite flags on fire extinguishers & AEDs.
  if (loc.source === 'crew') {
    return false;
  }
  const name = (loc.name || '').trim();
  if (!name) return true;
  if (HARD_CLUTTER_REGEX.test(name)) return true;
  if (AIRLINE_COUNTER_REGEX.test(name)) return true;
  return false;
};

const COFFEE_RE =
  /\b(starbucks|dunkin|coffee|cafe|espresso|barn[ie']+s|peet'?s|caribou|tim horton|cinnabon|auntie anne|krispy kreme|einstein|jamba|smoothie|juice|bakery|bagel|zaza|foxtrail|fox tail|foxtail|lavazza|illy|tea|boba|carvel)\b/i;

const FOOD_RE =
  /\b(restaurant|grill|kitchen|bistro|burger|pizza|pizzeria|taco|bar\b|pub\b|taproom|cantina|steak|seafood|sushi|noodle|chao|panda|chick-fil-a|mcdonald|wendy|popeyes|firehouse|jersey mike|subway|chipotle|qdoba|moe'?s|panera|shake shack|chili'?s|outback|bahama breeze|cask|larder|mccoy'?s|frontera|wine bar|deli|sandwich|eats|dining|food court|macaroni|on the border|rubio|smashburger|five guys|blaze|potbelly|jimmy john|earl of sandwich|nathans|nathan'?s|villa italian|sbarro|pf chang|p\.f\. chang|wbg|world of beer|craft beer|brewery|tavern|house of blues|sunshine diner|summer house|ora|cava|sweetgreen|cucina|hemisphere|torn basil|farmair|camden food|cibo)\b/i;

const LOUNGE_RE =
  /\b(lounge|admirals club|sky club|united club|plaza premium|the club\b|centurion|escape lounge|uso\b|crew room|quiet room)\b/i;

const GROUND_TRANSIT_RE =
  /\b(rental car|car rental|rideshare|uber|lyft|taxi|ground transport|lax-it)\b/i;

const RAIL_BUS_TRANSIT_RE =
  /\b(brightline|train|tram|shuttle|apm|airtrain|skytrain|skylink|plane train|mia mover|skyconnect|monorail|bus\b|lynx|bct\b|trolley|metro|bart|dart|tri-rail|texrail|marta|rtd\b|cta\b|transit)\b/i;

const BAGGAGE_CLAIM_RE = /\bbaggage\s+claim\b/i;

const SECURITY_RE = /\b(tsa|kcm|security|checkpoint|clear\b|precheck|customs|global entry)\b/i;

const SHOP_RE =
  /\b(store|shop|market|duty free|hudson|news\b|sunglass|oakley|swarovski|brookstone|brighton|disney|universal|seaworld|ron jon|victoria'?s secret|lush|inmotion|johnston|murphy|mac cosmetics|harley|lids|epic universe|lego|blossom|gift|boutique|retail|candy|books|provisions)\b/i;

const cleanMapLabel = (name: string, existingShort?: string): string | undefined => {
  // Keep handcrafted short labels that weren't hard-chopped at 15 chars by legacy JSON imports
  if (existingShort && existingShort.trim().length > 0 && existingShort.length !== 15) {
    return existingShort.trim();
  }
  const cleaned = name
    .replace(/\s*[-–·]\s*(Food Court|Terminal C Palm Court|Terminal [ABC](?:,\s*#\d+)?|Main Terminal|East Hall|West Hall|Orlando Train Station|Gates?\s*[A-Z]?\d+\s*[-–]\s*[A-Z]?\d+|Gate\s*[A-Z]?\d+|C\d{3})\s*$/i, '')
    .replace(/\s+Car Rental Check-In$/i, ' Rental')
    .replace(/\s+Check-In$/i, '')
    .trim();
  if (!cleaned) return existingShort;
  return cleaned.length > 22 ? `${cleaned.slice(0, 21).trim()}…` : cleaned;
};

export const normalizeAirportSpot = (loc: CrewLocation): CrewLocation => {
  const name = loc.name || '';
  const shortLabel = cleanMapLabel(name, loc.shortLabel);

  // Keep Elevators / Escalators / Stairs cleanly typed as SERVICE utility pins (never SHOPPING!)
  if (UTILITY_NAV_RE.test(name)) {
    const cleanShort = /escalator/i.test(name)
      ? 'Escalator'
      : /stair/i.test(name)
        ? 'Stairs'
        : 'Elevator';
    return {
      ...loc,
      type: LocationType.SERVICE,
      airportCore: false,
      shortLabel: cleanShort,
    };
  }

  if (/\bchapel\b/i.test(name)) {
    return {
      ...loc,
      type: LocationType.SERVICE,
      shortLabel,
    };
  }

  if (BAGGAGE_CLAIM_RE.test(name) && !/\b(office|desk)\b/i.test(name)) {
    return {
      ...loc,
      airportCore: true,
      airportCoreKind: 'BAGGAGE',
      type: LocationType.SERVICE,
      shortLabel,
    };
  }

  if (SECURITY_RE.test(name)) {
    return {
      ...loc,
      airportCore: true,
      airportCoreKind: 'SECURITY',
      type: LocationType.SAFE_AREA,
      shortLabel,
    };
  }

  if (GROUND_TRANSIT_RE.test(name)) {
    return {
      ...loc,
      airportCore: true,
      airportCoreKind: 'GROUND',
      type: LocationType.SERVICE,
      shortLabel,
    };
  }

  if (RAIL_BUS_TRANSIT_RE.test(name)) {
    return {
      ...loc,
      airportCore: true,
      airportCoreKind: 'SHUTTLE',
      type: LocationType.SERVICE,
      shortLabel,
    };
  }

  if (LOUNGE_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.LOUNGE,
      shortLabel,
    };
  }

  if (COFFEE_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.COFFEE,
      shortLabel,
    };
  }

  if (FOOD_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.RESTAURANT,
      shortLabel,
    };
  }

  if (SHOP_RE.test(name)) {
    return {
      ...loc,
      type: LocationType.SHOPPING,
      shortLabel,
    };
  }

  return shortLabel ? { ...loc, shortLabel } : loc;
};

const flatDistanceMeters = (a: Coordinates, b: Coordinates): number => {
  const dLat = (a.latitude - b.latitude) * 111111;
  const dLon = (a.longitude - b.longitude) * 111111 * Math.cos(((a.latitude + b.latitude) / 2) * (Math.PI / 180));
  return Math.hypot(dLat, dLon);
};

const getUtilityBucket = (loc: CrewLocation): 'ELEVATOR' | 'ESCALATOR' | 'STAIRS' | null => {
  const name = loc.name || '';
  if (/escalator/i.test(name)) return 'ESCALATOR';
  if (/stair/i.test(name)) return 'STAIRS';
  if (/elevator/i.test(name)) return 'ELEVATOR';
  return null;
};

const canonicalSpotKey = (name: string): string =>
  name
    .toLowerCase()
    .replace(/\(via\s+[^)]+\)/g, '')
    .replace(/\s*[-–·]\s*(orlando train station|terminal [abc]|main terminal|food court|palm court|gates? \d+[-–]\d+).*$/i, '')
    .replace(/[^a-z0-9]/g, '');

/**
 * Collapses stacked duplicate Elevators, Escalators & Stairs (1 pin per ~95m per level)
 * and removes near-duplicate business/rental-car/rail pins at the same spot so the 3D map
 * stays crisp, informative, and clutter-free.
 */
export const dedupeAirportUtilitySpots = (locations: CrewLocation[]): CrewLocation[] => {
  const keptUtilities: Array<{ kind: string; level: string; coord: Coordinates }> = [];
  const keptNonUtilities: Array<{ key: string; level: string; coord: Coordinates }> = [];
  const result: CrewLocation[] = [];

  // Process curated/favorite spots first so curated Brightline, Baggage Claim & Mall spots win ties
  const ordered = [...locations].sort((a, b) => {
    const scoreA = (a.isCrewFavorite ? 4 : 0) + (a.airportCore ? 2 : 0) + (a.crewTip ? 1 : 0);
    const scoreB = (b.isCrewFavorite ? 4 : 0) + (b.airportCore ? 2 : 0) + (b.crewTip ? 1 : 0);
    return scoreB - scoreA;
  });

  for (const loc of ordered) {
    if (!loc.coordinate) continue;
    const levelKey = (loc.level || 'ALL').toLowerCase().trim();
    const utilKind = getUtilityBucket(loc);

    if (utilKind) {
      const tooClose = keptUtilities.some(
        (u) =>
          u.kind === utilKind &&
          u.level === levelKey &&
          flatDistanceMeters(u.coord, loc.coordinate) < 165
      );
      if (tooClose) continue;
      keptUtilities.push({ kind: utilKind, level: levelKey, coord: loc.coordinate });
      result.push(loc);
      continue;
    }

    const spotKey = canonicalSpotKey(loc.name || '');
    if (spotKey.length >= 5) {
      const isNearbyDuplicate = keptNonUtilities.some(
        (other) =>
          other.level === levelKey &&
          (other.key === spotKey ||
            (other.key.length >= 6 &&
              spotKey.length >= 6 &&
              (other.key.startsWith(spotKey) || spotKey.startsWith(other.key)))) &&
          flatDistanceMeters(other.coord, loc.coordinate) < 90
      );
      if (isNearbyDuplicate) continue;
      keptNonUtilities.push({ key: spotKey, level: levelKey, coord: loc.coordinate });
    }

    result.push(loc);
  }

  return result;
};
