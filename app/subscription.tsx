import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  SafeAreaView,
  Alert,
  Linking,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/theme/theme';
import {
  SubscriptionService,
  PlanDetailsMap,
  DEFAULT_PLAN_DETAILS,
} from '../src/services/SubscriptionService';
import { useAuth } from '../src/context/AuthContext';

export default function SubscriptionScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'annual'>('monthly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [planDetails, setPlanDetails] = useState<PlanDetailsMap>(DEFAULT_PLAN_DETAILS);
  const [proStatus, setProStatus] = useState(SubscriptionService.getCachedProStatus());

  const storeAccountLabel = Platform.OS === 'android' ? 'Google Play' : 'Apple ID';

  useEffect(() => {
    let active = true;
    const unsubscribe = SubscriptionService.subscribe((next) => {
      if (active) setProStatus(next);
    });
    void (async () => {
      await SubscriptionService.init(user?.id);
      const [details, status] = await Promise.all([
        SubscriptionService.getPlanDetails(),
        SubscriptionService.getProStatus(user?.id),
      ]);
      if (active) {
        setPlanDetails(details);
        setProStatus(status);
      }
    })();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [user?.id]);

  const selectedPlanDetails = planDetails[selectedPlan];

  const handleStartTrial = async () => {
    setIsProcessing(true);
    try {
      const result = await SubscriptionService.purchasePlan(selectedPlan, user?.id);
      if (result.success) {
        const activationMessage = selectedPlanDetails.hasFreeTrial
          ? `Welcome to YoFly Pro! Your ${selectedPlanDetails.trialDurationPhrase} free trial is active and all features are unlocked.`
          : 'Welcome to YoFly Pro! Your subscription is active and all features are unlocked.';
        Alert.alert(
          'YoFly Pro Activated!',
          activationMessage,
          [{ text: 'Get Started', onPress: () => router.back() }]
        );
      } else if (result.error && result.error !== 'Purchase cancelled.') {
        Alert.alert('Subscription Info', result.error);
      }
    } catch (error: any) {
      Alert.alert('Error', error?.message || 'Unable to complete purchase.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestorePurchases = async () => {
    setIsProcessing(true);
    try {
      const result = await SubscriptionService.restorePurchases(user?.id);
      if (result.success && result.isPro) {
        Alert.alert('Purchases Restored', 'Your YoFly Pro subscription status has been verified.');
      } else {
        Alert.alert(
          'No Active Subscription',
          `No prior active YoFly Pro subscription was found for your ${storeAccountLabel} account.`
        );
      }
    } catch (error: any) {
      Alert.alert('Restore Failed', error?.message || 'Unable to restore purchases.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.colors.text }]}>YoFly Pro</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.badgeContainer}>
          <Image
            source={require('../assets/yofly_crew_pro_elite_badge_clean.png')}
            style={styles.badgeImage}
            resizeMode="contain"
          />
        </View>

        <Text style={[styles.title, { color: theme.colors.text }]}>Unlock Everything with YoFly Pro</Text>
        <Text style={[styles.subtitle, { color: theme.colors.textMuted }]}>
          Built exclusively for flight crew.{' '}
          {selectedPlanDetails.hasFreeTrial
            ? `Includes a ${selectedPlanDetails.trialDurationPhrase} free trial, cancel any time.`
            : 'Cancel any time.'}
        </Text>

        <View style={styles.featuresList}>
          <View style={styles.featureRow}>
            <View style={[styles.iconCircle, { backgroundColor: '#FF3B3022' }]}>
              <Ionicons name="alert-circle" size={20} color="#FF3B30" />
            </View>
            <View style={styles.featureCopy}>
              <Text style={[styles.featureTitle, { color: theme.colors.text }]}>Emergency Beacon SOS Safety</Text>
              <Text style={[styles.featureSub, { color: theme.colors.textMuted }]}>
                Instant emergency contact SMS dispatch & automated safety check-ins on layovers.
              </Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <View style={[styles.iconCircle, { backgroundColor: '#34C75922' }]}>
              <Ionicons name="pricetags" size={20} color="#34C759" />
            </View>
            <View style={styles.featureCopy}>
              <Text style={[styles.featureTitle, { color: theme.colors.text }]}>Unlimited Marketplace & Crashpad Posting</Text>
              <Text style={[styles.featureSub, { color: theme.colors.textMuted }]}>
                Post gear, luggage, services & crashpad listings with no limits.
              </Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <View style={[styles.iconCircle, { backgroundColor: '#00E5FF22' }]}>
              <Ionicons name="shield-checkmark" size={20} color="#00E5FF" />
            </View>
            <View style={styles.featureCopy}>
              <Text style={[styles.featureTitle, { color: theme.colors.text }]}>YoFly Crew Pro Elite Badge</Text>
              <Text style={[styles.featureSub, { color: theme.colors.textMuted }]}>
                Stand out with the verified Pro Elite badge across your crew profile.
              </Text>
            </View>
          </View>

          <View style={styles.featureRow}>
            <View style={[styles.iconCircle, { backgroundColor: '#AF52DE22' }]}>
              <Ionicons name="sparkles" size={20} color="#AF52DE" />
            </View>
            <View style={styles.featureCopy}>
              <Text style={[styles.featureTitle, { color: theme.colors.text }]}>Early Access to New Pro Crew Tools</Text>
              <Text style={[styles.featureSub, { color: theme.colors.textMuted }]}>
                Includes every upcoming Pro upgrade automatically as we roll them out.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.plansContainer}>
          <TouchableOpacity
            style={[
              styles.planCard,
              selectedPlan === 'monthly' && { borderColor: '#00E5FF', backgroundColor: '#00E5FF10' },
            ]}
            onPress={() => setSelectedPlan('monthly')}
          >
            <View style={styles.planHeader}>
              <Text style={[styles.planTitle, { color: theme.colors.text }]}>Monthly Plan</Text>
              {planDetails.monthly.hasFreeTrial && (
                <View style={styles.trialBadge}>
                  <Text style={styles.trialBadgeText}>
                    {planDetails.monthly.trialTitle.toUpperCase()} FREE TRIAL
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.planPrice, { color: '#00E5FF' }]}>
              {planDetails.monthly.priceString} <Text style={styles.periodText}>/ month</Text>
            </Text>
            <Text style={[styles.planSub, { color: theme.colors.textMuted }]}>
              {planDetails.monthly.hasFreeTrial
                ? `Cancel anytime during ${planDetails.monthly.trialDurationPhrase} trial.`
                : 'Billed monthly. Cancel anytime.'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.planCard,
              selectedPlan === 'annual' && { borderColor: '#00E5FF', backgroundColor: '#00E5FF10' },
            ]}
            onPress={() => setSelectedPlan('annual')}
          >
            <View style={styles.planHeader}>
              <Text style={[styles.planTitle, { color: theme.colors.text }]}>Annual Plan</Text>
              <View style={[styles.trialBadge, { backgroundColor: '#34C759' }]}>
                <Text style={styles.trialBadgeText}>
                  SAVE {planDetails.savePercent}%
                  {planDetails.annual.hasFreeTrial
                    ? ` • ${planDetails.annual.trialTitle.toUpperCase()} FREE`
                    : ''}
                </Text>
              </View>
            </View>
            <Text style={[styles.planPrice, { color: '#00E5FF' }]}>
              {planDetails.annual.priceString} <Text style={styles.periodText}>/ year</Text>
            </Text>
            <Text style={[styles.planSub, { color: theme.colors.textMuted }]}>
              {planDetails.annual.pricePerMonthString
                ? `Equal to ${planDetails.annual.pricePerMonthString}/month billed annually.`
                : 'Billed annually. Cancel anytime.'}
            </Text>
          </TouchableOpacity>
        </View>

        {proStatus.isPro ? (
          <View
            style={[
              styles.actionButton,
              { backgroundColor: '#34C75922', borderWidth: 1, borderColor: '#34C759' },
            ]}
          >
            <Text style={[styles.actionButtonText, { color: '#34C759' }]}>
              {proStatus.isLifetime ? 'Founding Crew Lifetime Pro Active' : 'YoFly Pro Active'}
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.actionButton, isProcessing && { opacity: 0.7 }]}
            onPress={handleStartTrial}
            disabled={isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color="#000000" />
            ) : (
              <Text style={styles.actionButtonText}>
                {selectedPlanDetails.hasFreeTrial
                  ? `Start ${selectedPlanDetails.trialTitle} Free Trial`
                  : 'Subscribe Now'}
              </Text>
            )}
          </TouchableOpacity>
        )}

        <View style={styles.disclaimerContainer}>
          <Text style={[styles.disclaimerText, { color: theme.colors.textMuted }]}>
            {selectedPlanDetails.hasFreeTrial ? (
              <>
                • <Text style={{ fontWeight: '700' }}>{selectedPlanDetails.trialTitle} Free Trial:</Text> New subscribers receive a {selectedPlanDetails.trialDurationPhrase} free trial. You will not be charged if you cancel at least 24 hours before the trial ends.{'\n'}
              </>
            ) : null}
            • <Text style={{ fontWeight: '700' }}>Auto-Renewal:</Text> Payment will be charged to your {storeAccountLabel} account at confirmation of purchase. Subscriptions automatically renew unless auto-renew is turned off at least 24 hours before the end of the current period ({planDetails.monthly.priceString}/month for Monthly Plan or {planDetails.annual.priceString}/year for Annual Plan).{'\n'}
            • <Text style={{ fontWeight: '700' }}>Manage Subscriptions:</Text> You can manage or cancel your subscription at any time in your {storeAccountLabel} Account Settings after purchase.
          </Text>
        </View>

        <View style={styles.footerLinks}>
          <TouchableOpacity onPress={handleRestorePurchases}>
            <Text style={[styles.footerText, { color: theme.colors.textMuted }]}>Restore Purchases</Text>
          </TouchableOpacity>
          <Text style={[styles.footerText, { color: theme.colors.textMuted }]}> • </Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://yoflycrew.com/terms.html')}>
            <Text style={[styles.footerText, { color: '#00E5FF', textDecorationLine: 'underline' }]}>Terms of Use (EULA)</Text>
          </TouchableOpacity>
          <Text style={[styles.footerText, { color: theme.colors.textMuted }]}> • </Text>
          <TouchableOpacity onPress={() => Linking.openURL('https://yoflycrew.com/privacy.html')}>
            <Text style={[styles.footerText, { color: '#00E5FF', textDecorationLine: 'underline' }]}>Privacy Policy</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ffffff15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  badgeContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  badgeImage: {
    width: 140,
    height: 140,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  featuresList: {
    marginBottom: 24,
    gap: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureCopy: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  featureSub: {
    fontSize: 13,
    marginTop: 2,
  },
  plansContainer: {
    gap: 12,
    marginBottom: 24,
  },
  planCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#ffffff20',
    backgroundColor: '#ffffff08',
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  planTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  trialBadge: {
    backgroundColor: '#00E5FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  trialBadgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '800',
  },
  planPrice: {
    fontSize: 24,
    fontWeight: '900',
  },
  periodText: {
    fontSize: 14,
    fontWeight: '500',
  },
  planSub: {
    fontSize: 12,
    marginTop: 4,
  },
  actionButton: {
    backgroundColor: '#00E5FF',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  actionButtonText: {
    color: '#000000',
    fontSize: 17,
    fontWeight: '800',
  },
  disclaimerContainer: {
    paddingHorizontal: 8,
    marginBottom: 20,
  },
  disclaimerText: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  footerLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
  },
});
