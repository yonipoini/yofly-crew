import { Platform } from 'react-native';
import {
  initConnection,
  fetchProducts,
  requestPurchase,
  finishTransaction,
  restorePurchases as iapRestorePurchases,
  getActiveSubscriptions,
  hasActiveSubscriptions,
  purchaseUpdatedListener,
  purchaseErrorListener,
  isEligibleForIntroOfferIOS,
  type ProductSubscription,
  type ProductSubscriptionAndroid,
  type ProductSubscriptionIOS,
  type Purchase,
  type SubscriptionOffer,
} from 'expo-iap';
import { supabase } from '../lib/supabase';

export type ProPlanTier = 'FREE' | 'LIFETIME' | 'MONTHLY' | 'ANNUAL';

export interface ProStatusInfo {
  isPro: boolean;
  plan: ProPlanTier;
  isLifetime: boolean;
}

export const IAP_PRODUCT_IDS = {
  // Apple App Store Connect product IDs (unchanged)
  IOS_MONTHLY: 'com.yoflycrew.app.pro',
  IOS_ANNUAL: 'com.yoflycrew.app.pro.annual',
  // Google Play Console subscription product IDs (Play disallows dots in new subscription IDs)
  ANDROID_MONTHLY: 'yofly_pro_monthly',
  ANDROID_ANNUAL: 'yofly_pro_annual',
  // Active platform shortcuts
  MONTHLY: Platform.OS === 'android' ? 'yofly_pro_monthly' : 'com.yoflycrew.app.pro',
  ANNUAL: Platform.OS === 'android' ? 'yofly_pro_annual' : 'com.yoflycrew.app.pro.annual',
  ENTITLEMENT_ID: 'pro_access',
};

const ALL_SUBSCRIPTION_SKUS = [IAP_PRODUCT_IDS.MONTHLY, IAP_PRODUCT_IDS.ANNUAL];

export interface PlanPricingInfo {
  loaded: boolean;
  available: boolean;
  price: number;
  priceString: string;
  pricePerMonthString: string | null;
  hasFreeTrial: boolean;
  trialTitle: string;
  trialDurationPhrase: string;
  androidOfferToken?: string | null;
}

export interface PlanDetailsMap {
  monthly: PlanPricingInfo;
  annual: PlanPricingInfo;
  savePercent: number;
}

// Safe defaults: NEVER advertise a free trial unless StoreKit / Google Play confirms an active free intro offer.
export const DEFAULT_PLAN_DETAILS: PlanDetailsMap = {
  monthly: {
    loaded: false,
    available: false,
    price: 9.99,
    priceString: '$9.99',
    pricePerMonthString: '$9.99',
    hasFreeTrial: false,
    trialTitle: '',
    trialDurationPhrase: '',
  },
  annual: {
    loaded: false,
    available: false,
    price: 99.0,
    priceString: '$99.00',
    pricePerMonthString: '$8.25',
    hasFreeTrial: false,
    trialTitle: '',
    trialDurationPhrase: '',
  },
  savePercent: 17,
};

function formatCurrencyAmount(amount: number, currency?: string | null): string {
  try {
    if (currency) {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
    }
  } catch {
    // Fall back to USD-style formatting if Intl currency fails
  }
  return `$${amount.toFixed(2)}`;
}

function formatTrialPeriod(
  periodUnitRaw?: string | null,
  numPeriodsRaw?: string | number | null
): { title: string; phrase: string } | null {
  const units = Number(numPeriodsRaw || 0);
  const unit = (periodUnitRaw || '').toUpperCase();
  if (!units || units <= 0) return null;

  if (unit === 'WEEK' || unit === 'W') {
    const totalDays = units * 7;
    return { title: `${totalDays}-Day`, phrase: `${totalDays}-day` };
  }
  if (unit === 'DAY' || unit === 'D') {
    return { title: `${units}-Day`, phrase: `${units}-day` };
  }
  if (unit === 'MONTH' || unit === 'M') {
    return { title: `${units}-Month`, phrase: `${units}-month` };
  }
  if (unit === 'YEAR' || unit === 'Y') {
    return { title: `${units}-Year`, phrase: `${units}-year` };
  }
  return null;
}

function parseIso8601BillingPeriod(iso?: string | null): { title: string; phrase: string } | null {
  if (!iso) return null;
  const match = /^P(\d+)([DWMY])$/i.exec(iso.trim());
  if (!match) return null;
  return formatTrialPeriod(match[2], Number(match[1]));
}

function isIOSProduct(product: ProductSubscription): product is ProductSubscriptionIOS {
  return product.platform === 'ios';
}

function isAndroidProduct(product: ProductSubscription): product is ProductSubscriptionAndroid {
  return product.platform === 'android';
}

function selectBestAndroidOffer(product: ProductSubscriptionAndroid): {
  offer?: SubscriptionOffer;
  hasFreeTrial: boolean;
  trialTitle: string;
  trialDurationPhrase: string;
  basePrice?: number;
  baseDisplayPrice?: string;
  baseCurrency?: string;
} {
  const offers = Array.isArray(product.subscriptionOffers) ? product.subscriptionOffers : [];
  if (offers.length === 0) {
    return { hasFreeTrial: false, trialTitle: '', trialDurationPhrase: '' };
  }

  // Prefer an offer that includes a free trial phase (price === 0 / free-trial paymentMode)
  let trialOffer: SubscriptionOffer | undefined;
  let trialPeriod: { title: string; phrase: string } | null = null;

  for (const offer of offers) {
    const mode = String(offer.paymentMode || '').toLowerCase();
    const phases = (offer.pricingPhasesAndroid as any)?.pricingPhaseList as Array<any> | undefined;
    const freePhase = Array.isArray(phases)
      ? phases.find((phase) => Number(phase?.priceAmountMicros ?? -1) === 0)
      : undefined;

    if (freePhase) {
      const parsed =
        parseIso8601BillingPeriod(freePhase.billingPeriod) ||
        (offer.period ? formatTrialPeriod(offer.period.unit, Number(offer.period.value || 0) * Number(offer.periodCount || 1)) : null);
      if (parsed) {
        trialOffer = offer;
        trialPeriod = parsed;
        break;
      }
    } else if (mode === 'free-trial' || mode === 'freetrial' || mode === 'free_trial') {
      const parsed = offer.period
        ? formatTrialPeriod(offer.period.unit, Number(offer.period.value || 0) * Number(offer.periodCount || 1))
        : null;
      if (parsed) {
        trialOffer = offer;
        trialPeriod = parsed;
        break;
      }
    }
  }

  const chosen = trialOffer || offers[0];
  const phases = (chosen.pricingPhasesAndroid as any)?.pricingPhaseList as Array<any> | undefined;
  const paidPhase = Array.isArray(phases)
    ? [...phases].reverse().find((phase) => Number(phase?.priceAmountMicros ?? 0) > 0)
    : undefined;

  const basePrice = paidPhase?.priceAmountMicros
    ? Number(paidPhase.priceAmountMicros) / 1_000_000
    : chosen.price > 0
      ? chosen.price
      : undefined;
  const baseDisplayPrice = paidPhase?.formattedPrice || (chosen.price > 0 ? chosen.displayPrice : undefined);
  const baseCurrency = paidPhase?.priceCurrencyCode || chosen.currency || product.currency;

  return {
    offer: chosen,
    hasFreeTrial: Boolean(trialOffer && trialPeriod),
    trialTitle: trialPeriod?.title || '',
    trialDurationPhrase: trialPeriod?.phrase || '',
    basePrice,
    baseDisplayPrice,
    baseCurrency: baseCurrency || undefined,
  };
}

function buildPlanPricing(
  product: ProductSubscription | undefined,
  fallback: PlanPricingInfo,
  isAnnual: boolean,
  isEligibleForIntro: boolean
): PlanPricingInfo {
  if (!product) {
    return { ...fallback, loaded: true, available: false, hasFreeTrial: false };
  }

  let numericPrice = typeof product.price === 'number' && product.price > 0 ? product.price : fallback.price;
  let displayPrice = product.displayPrice || formatCurrencyAmount(numericPrice, product.currency);
  let currency = product.currency;
  let hasFreeTrial = false;
  let trialTitle = '';
  let trialDurationPhrase = '';
  let androidOfferToken: string | null = null;

  if (isAndroidProduct(product)) {
    const best = selectBestAndroidOffer(product);
    androidOfferToken = best.offer?.offerTokenAndroid || null;
    if (best.basePrice && best.basePrice > 0) {
      numericPrice = best.basePrice;
    }
    if (best.baseDisplayPrice) {
      displayPrice = best.baseDisplayPrice;
    }
    if (best.baseCurrency) {
      currency = best.baseCurrency;
    }
    hasFreeTrial = best.hasFreeTrial;
    trialTitle = best.trialTitle;
    trialDurationPhrase = best.trialDurationPhrase;
  } else if (isIOSProduct(product) && isEligibleForIntro) {
    // 1. Prefer standardized StoreKit 2 subscriptionOffers (accurate period.value * periodCount)
    const introOffer = product.subscriptionOffers?.find((offer) => {
      const offerType = String((offer as any)?.type || '').toLowerCase();
      const offerMode = String((offer as any)?.paymentMode || '').toLowerCase();
      return (
        (offerType === 'introductory' || offerType === 'intro') &&
        (offerMode === 'free-trial' || offerMode === 'freetrial' || offerMode === 'free_trial')
      );
    });

    if (introOffer && (introOffer as any).period) {
      const offerPeriod = (introOffer as any).period as { unit?: string; value?: number };
      const count = Number((introOffer as any).periodCount || 1);
      const totalUnits = Number(offerPeriod.value || 0) * (count > 0 ? count : 1);
      const period = formatTrialPeriod(offerPeriod.unit, totalUnits);
      if (period) {
        hasFreeTrial = true;
        trialTitle = period.title;
        trialDurationPhrase = period.phrase;
      }
    }

    // 2. Fallback to legacy iOS introductoryPrice* fields if subscriptionOffers is absent
    if (!hasFreeTrial) {
      const paymentMode = String(product.introductoryPricePaymentModeIOS || '').toLowerCase();
      const isFreeTrialMode =
        paymentMode === 'free-trial' ||
        paymentMode === 'freetrial' ||
        paymentMode === 'free_trial';

      if (isFreeTrialMode) {
        const period = formatTrialPeriod(
          product.introductoryPriceSubscriptionPeriodIOS,
          product.introductoryPriceNumberOfPeriodsIOS
        );
        if (period) {
          hasFreeTrial = true;
          trialTitle = period.title;
          trialDurationPhrase = period.phrase;
        }
      }
    }
  }

  const pricePerMonthString = isAnnual
    ? formatCurrencyAmount(numericPrice / 12, currency)
    : displayPrice;

  return {
    loaded: true,
    available: true,
    price: numericPrice,
    priceString: displayPrice,
    pricePerMonthString,
    hasFreeTrial,
    trialTitle,
    trialDurationPhrase,
    androidOfferToken,
  };
}

let isInitialized = false;
let initPromise: Promise<void> | null = null;
let cachedProducts: ProductSubscription[] = [];
let activeUserId: string | undefined;
let cachedProStatus: ProStatusInfo = { isPro: false, plan: 'FREE', isLifetime: false };
const proListeners = new Set<(status: ProStatusInfo) => void>();

function notifyProListeners(next: ProStatusInfo) {
  cachedProStatus = next;
  proListeners.forEach((listener) => {
    try {
      listener(next);
    } catch {
      // Ignore individual listener errors
    }
  });
}

async function resolveCurrentUserId(explicitUserId?: string): Promise<string | undefined> {
  if (explicitUserId) {
    activeUserId = explicitUserId;
    return explicitUserId;
  }
  if (activeUserId) return activeUserId;
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session?.user?.id) {
      activeUserId = data.session.user.id;
      return activeUserId;
    }
  } catch {
    // Ignore session lookup errors
  }
  return undefined;
}

async function fetchRemoteProStatus(userId?: string): Promise<ProStatusInfo | null> {
  const uid = await resolveCurrentUserId(userId);
  if (!uid) return null;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('is_pro, pro_plan, pro_expires_at')
      .eq('id', uid)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const plan = (String((data as any).pro_plan || 'FREE').toUpperCase() as ProPlanTier) || 'FREE';
    const expiresAt = (data as any).pro_expires_at ? Date.parse((data as any).pro_expires_at) : null;
    const isLifetime = plan === 'LIFETIME';
    const isNotExpired = !expiresAt || Number.isNaN(expiresAt) || expiresAt > Date.now();
    const isPro = isLifetime || (Boolean((data as any).is_pro) && isNotExpired);

    return {
      isPro,
      plan: isPro ? (plan === 'FREE' ? 'MONTHLY' : plan) : 'FREE',
      isLifetime,
    };
  } catch {
    return null;
  }
}

async function persistProToRemote(plan: 'MONTHLY' | 'ANNUAL', userId?: string): Promise<void> {
  const uid = await resolveCurrentUserId(userId);
  if (!uid) return;

  try {
    // Never overwrite LIFETIME founding crew status
    const current = await fetchRemoteProStatus(uid);
    if (current?.isLifetime) return;

    await supabase
      .from('profiles')
      .update({
        is_pro: true,
        pro_plan: plan,
        pro_updated_at: new Date().toISOString(),
      })
      .eq('id', uid);
  } catch (err) {
    console.warn('[SubscriptionService] Failed to sync Pro status to profile:', err);
  }
}

const STORE_NAME = Platform.OS === 'android' ? 'Google Play' : 'the App Store';

export const SubscriptionService = {
  getCachedProStatus(): ProStatusInfo {
    return cachedProStatus;
  },

  subscribe(listener: (status: ProStatusInfo) => void): () => void {
    proListeners.add(listener);
    return () => {
      proListeners.delete(listener);
    };
  },

  async init(userId?: string): Promise<void> {
    if (userId) {
      activeUserId = userId;
    }
    if (isInitialized) return;
    if (initPromise) return initPromise;

    initPromise = (async () => {
      try {
        if (Platform.OS === 'ios' || Platform.OS === 'android') {
          await initConnection();
          isInitialized = true;
        }
      } catch (error) {
        console.warn('[SubscriptionService] Store connection init error:', error);
      } finally {
        initPromise = null;
      }
    })();

    return initPromise;
  },

  async fetchStoreProducts(): Promise<ProductSubscription[]> {
    await this.init();
    if (!isInitialized) return [];

    try {
      const products = await fetchProducts({
        skus: ALL_SUBSCRIPTION_SKUS,
        type: 'subs',
      });
      const list = Array.isArray(products) ? (products as ProductSubscription[]) : [];
      cachedProducts = list;
      return list;
    } catch (error) {
      console.warn('[SubscriptionService] Error fetching store products:', error);
      return cachedProducts;
    }
  },

  async getPlanDetails(): Promise<PlanDetailsMap> {
    try {
      const products = await this.fetchStoreProducts();
      const monthlyProduct = products.find((p) => p.id === IAP_PRODUCT_IDS.MONTHLY);
      const annualProduct = products.find((p) => p.id === IAP_PRODUCT_IDS.ANNUAL);

      let isEligibleForIntro = false;
      if (Platform.OS === 'ios') {
        const iosProduct = [monthlyProduct, annualProduct].find(
          (p): p is ProductSubscriptionIOS => Boolean(p && isIOSProduct(p) && p.subscriptionGroupIdIOS)
        );
        if (iosProduct?.subscriptionGroupIdIOS) {
          try {
            isEligibleForIntro = Boolean(
              await isEligibleForIntroOfferIOS(iosProduct.subscriptionGroupIdIOS)
            );
          } catch (eligErr) {
            console.warn('[SubscriptionService] Intro offer eligibility check skipped:', eligErr);
            isEligibleForIntro = false;
          }
        }
      }

      const monthly = buildPlanPricing(
        monthlyProduct,
        DEFAULT_PLAN_DETAILS.monthly,
        false,
        isEligibleForIntro
      );
      const annual = buildPlanPricing(
        annualProduct,
        DEFAULT_PLAN_DETAILS.annual,
        true,
        isEligibleForIntro
      );

      const yearlyMonthlyCost = monthly.price * 12;
      const savePercent =
        yearlyMonthlyCost > 0 && annual.price < yearlyMonthlyCost
          ? Math.round((1 - annual.price / yearlyMonthlyCost) * 100)
          : DEFAULT_PLAN_DETAILS.savePercent;

      return { monthly, annual, savePercent };
    } catch (error) {
      console.warn('[SubscriptionService] Error loading plan details:', error);
      return {
        ...DEFAULT_PLAN_DETAILS,
        monthly: { ...DEFAULT_PLAN_DETAILS.monthly, loaded: true },
        annual: { ...DEFAULT_PLAN_DETAILS.annual, loaded: true },
      };
    }
  },

  async purchasePlan(
    planType: 'monthly' | 'annual',
    userId?: string
  ): Promise<{ success: boolean; purchase?: Purchase; error?: string }> {
    await this.init(userId);
    if (!isInitialized) {
      return {
        success: false,
        error: `Unable to connect to ${STORE_NAME}. Please ensure In-App Purchases are enabled on your device.`,
      };
    }

    const targetProductId =
      planType === 'monthly' ? IAP_PRODUCT_IDS.MONTHLY : IAP_PRODUCT_IDS.ANNUAL;

    // Ensure product is loaded from StoreKit / Google Play before requesting purchase
    let products = cachedProducts;
    if (!products.find((p) => p.id === targetProductId)) {
      products = await this.fetchStoreProducts();
    }
    const targetProduct = products.find((p) => p.id === targetProductId);
    if (!targetProduct) {
      return {
        success: false,
        error: `This subscription plan is currently unavailable from ${STORE_NAME}. Please try again in a moment.`,
      };
    }

    const androidOfferToken = isAndroidProduct(targetProduct)
      ? selectBestAndroidOffer(targetProduct).offer?.offerTokenAndroid || null
      : null;

    return new Promise((resolve) => {
      let settled = false;
      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      let updateSub: { remove: () => void } | null = null;
      let errorSub: { remove: () => void } | null = null;

      const finish = (result: { success: boolean; purchase?: Purchase; error?: string }) => {
        if (settled) return;
        settled = true;
        if (timeoutId) clearTimeout(timeoutId);
        updateSub?.remove();
        errorSub?.remove();
        resolve(result);
      };

      updateSub = purchaseUpdatedListener(async (purchase: Purchase) => {
        if (purchase.productId !== targetProductId) return;
        try {
          await finishTransaction({ purchase, isConsumable: false });
        } catch (finishErr) {
          console.warn('[SubscriptionService] finishTransaction warning:', finishErr);
        }

        const planTier: 'MONTHLY' | 'ANNUAL' = planType === 'annual' ? 'ANNUAL' : 'MONTHLY';
        await persistProToRemote(planTier, userId);
        notifyProListeners({ isPro: true, plan: planTier, isLifetime: false });

        finish({ success: true, purchase });
      });

      errorSub = purchaseErrorListener((err) => {
        const code = String((err as any)?.code || '').toLowerCase();
        const message = String(err?.message || '');
        const isCancelled =
          code.includes('cancel') || message.toLowerCase().includes('cancel');
        if (isCancelled) {
          finish({ success: false, error: 'Purchase cancelled.' });
          return;
        }
        finish({
          success: false,
          error: message || 'Unable to complete purchase. Please try again.',
        });
      });

      timeoutId = setTimeout(() => {
        finish({
          success: false,
          error: `The ${STORE_NAME} request timed out. Please try again.`,
        });
      }, 90_000);

      void requestPurchase({
        request: {
          apple: { sku: targetProductId },
          google: {
            skus: [targetProductId],
            ...(androidOfferToken
              ? { subscriptionOffers: [{ sku: targetProductId, offerToken: androidOfferToken }] }
              : {}),
          },
        },
        type: 'subs',
      }).catch((err: any) => {
        const code = String(err?.code || '').toLowerCase();
        const message = String(err?.message || '');
        if (code.includes('cancel') || message.toLowerCase().includes('cancel')) {
          finish({ success: false, error: 'Purchase cancelled.' });
        } else {
          finish({
            success: false,
            error: message || `Unable to start ${STORE_NAME} purchase.`,
          });
        }
      });
    });
  },

  async restorePurchases(userId?: string): Promise<{ success: boolean; isPro: boolean; error?: string }> {
    try {
      await this.init(userId);
      const remoteStatus = await fetchRemoteProStatus(userId);
      if (remoteStatus?.isPro) {
        notifyProListeners(remoteStatus);
        return { success: true, isPro: true };
      }

      if (!isInitialized) {
        return { success: false, isPro: false, error: `Unable to connect to ${STORE_NAME}.` };
      }
      await iapRestorePurchases();
      const active = await getActiveSubscriptions(ALL_SUBSCRIPTION_SKUS);
      const isPro = Array.isArray(active) && active.length > 0;
      if (isPro) {
        const hasAnnual = active.some((sub: any) => sub?.productId === IAP_PRODUCT_IDS.ANNUAL);
        const planTier: 'MONTHLY' | 'ANNUAL' = hasAnnual ? 'ANNUAL' : 'MONTHLY';
        await persistProToRemote(planTier, userId);
        notifyProListeners({ isPro: true, plan: planTier, isLifetime: false });
      }
      return { success: true, isPro };
    } catch (error: any) {
      return {
        success: false,
        isPro: false,
        error: error?.message || 'Restore failed.',
      };
    }
  },

  async getProStatus(userId?: string): Promise<ProStatusInfo> {
    try {
      const remoteStatus = await fetchRemoteProStatus(userId);
      if (remoteStatus?.isPro) {
        notifyProListeners(remoteStatus);
        return remoteStatus;
      }

      await this.init(userId);
      if (isInitialized) {
        const storeActive = Boolean(await hasActiveSubscriptions(ALL_SUBSCRIPTION_SKUS));
        if (storeActive) {
          const active = await getActiveSubscriptions(ALL_SUBSCRIPTION_SKUS).catch(() => []);
          const hasAnnual = Array.isArray(active) && active.some((sub: any) => sub?.productId === IAP_PRODUCT_IDS.ANNUAL);
          const planTier: 'MONTHLY' | 'ANNUAL' = hasAnnual ? 'ANNUAL' : 'MONTHLY';
          await persistProToRemote(planTier, userId);
          const next: ProStatusInfo = { isPro: true, plan: planTier, isLifetime: false };
          notifyProListeners(next);
          return next;
        }
      }

      const free: ProStatusInfo = { isPro: false, plan: 'FREE', isLifetime: false };
      notifyProListeners(free);
      return free;
    } catch {
      return cachedProStatus;
    }
  },

  async checkProStatus(userId?: string): Promise<boolean> {
    const status = await this.getProStatus(userId);
    return status.isPro;
  },
};
