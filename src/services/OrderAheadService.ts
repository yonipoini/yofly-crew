import { Alert, Linking, Platform } from 'react-native';
import { CrewLocation, LocationType } from '../types/locations';
import { AppTheme } from '../theme/theme';

export interface OrderAheadTarget {
  url: string;
  label: string;
  provider: string;
}

const CHAIN_ORDER_RULES: Array<{ pattern: RegExp; url: string; provider: string }> = [
  { pattern: /\bdunkin/i, url: 'https://www.dunkindonuts.com/en/menu', provider: "Dunkin'" },
  { pattern: /\bstarbucks/i, url: 'https://app.starbucks.com/menu', provider: 'Starbucks' },
  { pattern: /\bchick[- ]?fil[- ]?a/i, url: 'https://order.chick-fil-a.com/', provider: 'Chick-fil-A' },
  { pattern: /\bpanera/i, url: 'https://www.panerabread.com/en-us/home.html', provider: 'Panera' },
  { pattern: /\bshake\s*shack/i, url: 'https://order.shakeshack.com/', provider: 'Shake Shack' },
  { pattern: /\bchipotle/i, url: 'https://www.chipotle.com/order', provider: 'Chipotle' },
  { pattern: /\bmcdonald/i, url: 'https://www.mcdonalds.com/us/en-us/full-menu.html', provider: "McDonald's" },
  { pattern: /\bpanda\s*express/i, url: 'https://www.pandaexpress.com/order', provider: 'Panda Express' },
  { pattern: /\bsubway\b/i, url: 'https://order.subway.com/', provider: 'Subway' },
  { pattern: /\bjersey\s*mike/i, url: 'https://www.jerseymikes.com/menu', provider: "Jersey Mike's" },
  { pattern: /\bwendy'?s\b/i, url: 'https://order.wendys.com/', provider: "Wendy's" },
  { pattern: /\bburger\s*king/i, url: 'https://www.bk.com/menu', provider: 'Burger King' },
  { pattern: /\bpopeyes/i, url: 'https://www.popeyes.com/menu', provider: 'Popeyes' },
  { pattern: /\bauntie\s*anne/i, url: 'https://order.auntieannes.com/', provider: "Auntie Anne's" },
  { pattern: /\bcinnabon/i, url: 'https://order.cinnabon.com/', provider: 'Cinnabon' },
  { pattern: /\bjamba/i, url: 'https://order.jamba.com/', provider: 'Jamba' },
  { pattern: /\bsmoothie\s*king/i, url: 'https://order.smoothieking.com/', provider: 'Smoothie King' },
  { pattern: /\beinstein\s*bros/i, url: 'https://order.einsteinbros.com/', provider: 'Einstein Bros' },
  { pattern: /\bpeet'?s\b/i, url: 'https://order.peets.com/', provider: "Peet's Coffee" },
  { pattern: /\bcaribou\b/i, url: 'https://order.cariboucoffee.com/', provider: 'Caribou Coffee' },
  { pattern: /\btim\s*horton/i, url: 'https://www.timhortons.com/menu', provider: 'Tim Hortons' },
  { pattern: /\bpret\s*a\s*manger|\bpret\b/i, url: 'https://order.pret.com/', provider: 'Pret' },
  { pattern: /\bcava\b/i, url: 'https://order.cava.com/', provider: 'CAVA' },
  { pattern: /\bfive\s*guys/i, url: 'https://order.fiveguys.com/', provider: 'Five Guys' },
  { pattern: /\bqdoba/i, url: 'https://order.qdoba.com/', provider: 'Qdoba' },
  { pattern: /\bmoe'?s\b/i, url: 'https://order.moes.com/', provider: "Moe's" },
  { pattern: /\bchili'?s\b/i, url: 'https://www.chilis.com/menu', provider: "Chili's" },
  { pattern: /\boutback/i, url: 'https://order.outback.com/', provider: 'Outback' },
  { pattern: /\bblaze\s*pizza/i, url: 'https://order.blazepizza.com/', provider: 'Blaze Pizza' },
  { pattern: /\bpotbelly/i, url: 'https://www.potbelly.com/order', provider: 'Potbelly' },
  { pattern: /\bfirehouse\s*sub/i, url: 'https://order.firehousesubs.com/', provider: 'Firehouse Subs' },
  { pattern: /\bjimmy\s*john/i, url: 'https://online.jimmyjohns.com/', provider: "Jimmy John's" },
  { pattern: /\bkrispy\s*kreme/i, url: 'https://www.krispykreme.com/menu', provider: 'Krispy Kreme' },
  { pattern: /\btaco\s*bell/i, url: 'https://www.tacobell.com/food', provider: 'Taco Bell' },
  { pattern: /\bpei\s*wei/i, url: 'https://order.peiwei.com/', provider: 'Pei Wei' },
  { pattern: /\bearl\s*of\s*sandwich/i, url: 'https://earlofsandwichusa.com/order-online/', provider: 'Earl of Sandwich' },
  { pattern: /\bsweetgreen/i, url: 'https://order.sweetgreen.com/', provider: 'sweetgreen' },
  { pattern: /\bsmashburger/i, url: 'https://order.smashburger.com/', provider: 'Smashburger' },
];

// Official airport mobile pickup portals (Servy / Grab / Airport-branded)
const AIRPORT_ORDER_PORTALS: Record<string, { url: string; provider: string }> = {
  MCO: { url: 'https://orderatmco.com/', provider: 'OrderAtMCO' },
  DFW: { url: 'https://dfwordernow.com/', provider: 'DFW Order Now' },
  PHL: { url: 'https://orderatphl.com/', provider: 'OrderAtPHL' },
  IAH: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  HOU: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  ATL: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  ORD: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  CLT: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  DEN: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  LAX: { url: 'https://www.laxordernow.com/', provider: 'LAX Order Now' },
  JFK: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  EWR: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  LGA: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  SEA: { url: 'https://ordersea.com/', provider: 'OrderSEA' },
  MIA: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  BOS: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  SFO: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
  MSP: { url: 'https://asap.mspairport.com/', provider: 'MSP ASAP' },
  DTW: { url: 'https://www.grabairport.com/', provider: 'Grab Airport' },
};

const FOOD_NAME_HINTS =
  /(coffee|cafe|espresso|bakery|donut|bagel|pizza|burger|grill|kitchen|bistro|taco|sushi|noodle|bar|pub|taproom|deli|sandwich|market|eats|dining|food|smoothie|juice|chicken|bbq|steak|burrito|pretzel|ice cream|gelato|tea|boba)/i;

const cleanPlaceName = (name: string) =>
  name
    .replace(/\s*[-–(]\s*(level|terminal|airside|concourse|gate|gates|main terminal).*$/i, '')
    .trim();

export const OrderAheadService = {
  isOrderAheadEligible(location?: Pick<CrewLocation, 'name' | 'type' | 'websiteUri' | 'cuisine'> | null): boolean {
    if (!location) return false;

    if (
      location.type === LocationType.RESTAURANT ||
      location.type === LocationType.COFFEE ||
      location.type === LocationType.GROCERY
    ) {
      return true;
    }

    if (location.cuisine) {
      return true;
    }

    const name = location.name || '';
    if (CHAIN_ORDER_RULES.some((rule) => rule.pattern.test(name))) {
      return true;
    }

    return FOOD_NAME_HINTS.test(name);
  },

  resolveOrderAheadTarget(
    location?: Pick<CrewLocation, 'name' | 'type' | 'airportCode' | 'websiteUri' | 'googleMapsUri' | 'cuisine'> | null
  ): OrderAheadTarget | null {
    if (!location || !this.isOrderAheadEligible(location)) {
      return null;
    }

    const rawName = (location.name || '').trim();
    const cleanedName = cleanPlaceName(rawName) || rawName;
    const airportCode = (location.airportCode || '').trim().toUpperCase();

    // 1. Place's own official store-specific website if returned by Google Places / business profile
    if (location.websiteUri && /^https?:\/\//i.test(location.websiteUri)) {
      return {
        url: location.websiteUri,
        label: 'Order Ahead',
        provider: cleanedName,
      };
    }

    // 2. Official brand mobile order menu for major airport chains
    const chainMatch = CHAIN_ORDER_RULES.find((rule) => rule.pattern.test(cleanedName));
    if (chainMatch) {
      return {
        url: chainMatch.url,
        label: 'Order Ahead',
        provider: chainMatch.provider,
      };
    }

    // 3. Dedicated airport mobile pickup portal (OrderAtMCO, DFW Order Now, LAX Order Now, etc.)
    const airportPortal = airportCode ? AIRPORT_ORDER_PORTALS[airportCode] : undefined;
    if (airportPortal && !airportPortal.url.includes('grabairport.com')) {
      return {
        url: airportPortal.url,
        label: 'Order Ahead',
        provider: airportPortal.provider,
      };
    }

    // 4. Direct Google Business Profile URI when available (often includes native Order Online button)
    if (location.googleMapsUri && /^https?:\/\//i.test(location.googleMapsUri)) {
      return {
        url: location.googleMapsUri,
        label: 'Order Ahead',
        provider: cleanedName,
      };
    }

    // 5. Smart direct mobile-ordering search
    const query = encodeURIComponent(
      `${cleanedName}${airportCode ? ` ${airportCode} airport` : ''} order online menu`
    );
    return {
      url: `https://www.google.com/search?q=${query}`,
      label: 'Order Ahead',
      provider: cleanedName,
    };
  },

  async openOrderAhead(
    location: Pick<CrewLocation, 'name' | 'type' | 'airportCode' | 'websiteUri' | 'googleMapsUri' | 'cuisine'>,
    _theme?: AppTheme
  ): Promise<boolean> {
    const target = this.resolveOrderAheadTarget(location);
    if (!target || !target.url) {
      Alert.alert('Ordering Unavailable', 'Online ordering is not available for this location.');
      return false;
    }

    const url = target.url.trim();

    try {
      // Only invoke ExpoWebBrowser if it is already registered in this native binary's JSI runtime.
      // Never call require('expo-web-browser') dynamically so older OTA binaries cannot crash.
      const nativeWebBrowser =
        Platform.OS !== 'web' ? (globalThis as any)?.expo?.modules?.ExpoWebBrowser : null;

      if (nativeWebBrowser && typeof nativeWebBrowser.openBrowserAsync === 'function') {
        await nativeWebBrowser.openBrowserAsync(url, {
          dismissButtonStyle: 'done',
          presentationStyle: 'pageSheet',
          enableBarCollapsing: true,
        });
        return true;
      }

      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('Unable to Open Order Page', 'No browser is available to open online ordering.');
        return false;
      }

      await Linking.openURL(url);
      return true;
    } catch {
      try {
        await Linking.openURL(url);
        return true;
      } catch {
        Alert.alert('Unable to Open Order Page', 'Could not open mobile ordering right now.');
        return false;
      }
    }
  },
};
