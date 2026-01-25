import { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import RevenueCatUI from 'react-native-purchases-ui';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts, Shadows } from '@/constants/theme';
import { useSubscription } from '@/hooks/use-subscription';

type PlanType = 'yearly' | 'monthly' | 'lifetime';

interface FeatureItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgColor: string;
  title: string;
  description: string;
}

function FeatureItem({ icon, iconColor, iconBgColor, title, description }: FeatureItemProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.featureCard, { backgroundColor: colors.card }]}>
      <View style={[styles.featureIcon, { backgroundColor: iconBgColor }]}>
        <Ionicons name={icon} size={24} color={iconColor} />
      </View>
      <View style={styles.featureContent}>
        <Text style={[styles.featureTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
          {title}
        </Text>
        <Text style={[styles.featureDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
          {description}
        </Text>
      </View>
    </View>
  );
}

export default function PaywallScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('yearly');
  const [showRevenueCatPaywall, setShowRevenueCatPaywall] = useState(false);

  const {
    isLoading,
    isPurchasing,
    isRestoring,
    isPro,
    offering,
    error,
    purchase,
    restore,
    getMonthlyPackage,
    getYearlyPackage,
    getLifetimePackage,
  } = useSubscription();

  // Get packages from RevenueCat
  const monthlyPackage = getMonthlyPackage();
  const yearlyPackage = getYearlyPackage();
  const lifetimePackage = getLifetimePackage();

  // Redirect if user is already Pro
  useEffect(() => {
    if (isPro) {
      Alert.alert(
        'プレミアム会員です',
        'すでにプレミアム機能をご利用いただけます。',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }
  }, [isPro, router]);

  const handleClose = () => {
    router.back();
  };

  const handleSubscribe = async () => {
    let selectedPackage;
    
    switch (selectedPlan) {
      case 'yearly':
        selectedPackage = yearlyPackage;
        break;
      case 'monthly':
        selectedPackage = monthlyPackage;
        break;
      case 'lifetime':
        selectedPackage = lifetimePackage;
        break;
    }

    if (!selectedPackage) {
      // If no package available from RevenueCat, show the built-in paywall
      if (Platform.OS !== 'web') {
        setShowRevenueCatPaywall(true);
      } else {
        Alert.alert('エラー', '現在購入できません。しばらくしてからお試しください。');
      }
      return;
    }

    const success = await purchase(selectedPackage);
    
    if (success) {
      Alert.alert(
        '購入完了',
        'プレミアム機能をご利用いただけるようになりました！',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }
  };

  const handleRestore = async () => {
    const success = await restore();
    
    if (success) {
      Alert.alert(
        '復元完了',
        'プレミアム機能が復元されました！',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } else {
      Alert.alert(
        '復元できませんでした',
        '過去の購入履歴が見つかりませんでした。'
      );
    }
  };

  const handleOpenTerms = () => {
    router.push('/terms');
  };

  const handleOpenPrivacyPolicy = () => {
    router.push('/privacy-policy');
  };

  // Show RevenueCat's built-in paywall
  if (showRevenueCatPaywall && Platform.OS !== 'web') {
    return (
      <RevenueCatUI.Paywall
        onDismiss={() => setShowRevenueCatPaywall(false)}
        onPurchaseCompleted={() => {
          setShowRevenueCatPaywall(false);
          Alert.alert(
            '購入完了',
            'プレミアム機能をご利用いただけるようになりました！',
            [{ text: 'OK', onPress: () => router.back() }]
          );
        }}
        onRestoreCompleted={() => {
          setShowRevenueCatPaywall(false);
          Alert.alert(
            '復元完了',
            'プレミアム機能が復元されました！',
            [{ text: 'OK', onPress: () => router.back() }]
          );
        }}
      />
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
          読み込み中...
        </Text>
      </View>
    );
  }

  // Helper to get price string
  const getPrice = (plan: PlanType): string => {
    switch (plan) {
      case 'yearly':
        return yearlyPackage?.product.priceString ?? '¥4,800';
      case 'monthly':
        return monthlyPackage?.product.priceString ?? '¥500';
      case 'lifetime':
        return lifetimePackage?.product.priceString ?? '¥9,800';
    }
  };

  // Helper to get monthly equivalent for yearly plan
  const getMonthlyEquivalent = (): string => {
    if (yearlyPackage) {
      const yearlyPrice = yearlyPackage.product.price;
      const monthlyEquivalent = Math.floor(yearlyPrice / 12);
      return `¥${monthlyEquivalent.toLocaleString()}`;
    }
    return '¥400';
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={[colors.card + '80', colors.background]}
        style={[styles.header, { paddingTop: insets.top + Spacing.md }]}
      >
        <Pressable
          onPress={handleClose}
          style={({ pressed }) => [
            styles.closeButton,
            { backgroundColor: colors.card },
            pressed && { transform: [{ scale: 0.95 }] },
          ]}
        >
          <Ionicons name="close-circle-outline" size={24} color={colors.text} />
        </Pressable>
        <View style={[styles.premiumBadge, { backgroundColor: colors.primary + '15' }]}>
          <Ionicons name="diamond" size={16} color={colors.primary} />
          <Text style={[styles.premiumBadgeText, { color: colors.primary, fontFamily: Fonts.sans }]}>
            PREMIUM
          </Text>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Compact Hero Section */}
        <Animated.View entering={FadeIn.delay(100).duration(500)} style={styles.heroSection}>
          <View style={styles.heroRow}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={[colors.primary, '#A78BFA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.avatarGlow}
              />
              <View style={[styles.avatarBorder, { borderColor: colors.primary, backgroundColor: colors.background }]}>
                <Image
                  source={{ uri: 'https://avatars.githubusercontent.com/u/71575781?v=4' }}
                  style={styles.avatar}
                  contentFit="cover"
                />
              </View>
            </View>
            <View style={styles.heroTextContainer}>
              <Text style={[styles.heroTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
                プレミアムで{'\n'}推し活を加速。
              </Text>
              <Text style={[styles.heroSubtitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                特別な機能で、もっと楽しく。
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Error Message */}
        {error && (
          <View style={[styles.errorContainer, { backgroundColor: '#FF4D4D20' }]}>
            <Ionicons name="alert-circle" size={20} color="#FF4D4D" />
            <Text style={[styles.errorText, { color: '#FF4D4D', fontFamily: Fonts.sans }]}>
              {error}
            </Text>
          </View>
        )}

        {/* Plans Section */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.plansSection}>
          <Text style={[styles.plansTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
            プランを選択
          </Text>

          {/* Yearly Plan */}
          <Pressable
            onPress={() => setSelectedPlan('yearly')}
            style={({ pressed }) => [
              styles.planCard,
              {
                backgroundColor: colors.card,
                borderColor: selectedPlan === 'yearly' ? colors.primary : 'rgba(255, 255, 255, 0.05)',
                borderWidth: selectedPlan === 'yearly' ? 2 : 1,
              },
              selectedPlan === 'yearly' && Shadows.lg,
              pressed && { transform: [{ scale: 0.98 }] },
            ]}
          >
            {selectedPlan === 'yearly' && (
              <View style={[styles.planBadge, { backgroundColor: colors.primary }]}>
                <Text style={[styles.planBadgeText, { fontFamily: Fonts.sans }]}>
                  お得な年間プラン
                </Text>
              </View>
            )}
            <View style={styles.planContent}>
              <View style={styles.planLeft}>
                <View style={[styles.planRadio, { borderColor: selectedPlan === 'yearly' ? colors.primary : colors.border }]}>
                  {selectedPlan === 'yearly' && (
                    <View style={[styles.planRadioInner, { backgroundColor: colors.primary }]} />
                  )}
                </View>
                <View>
                  <Text style={[styles.planName, { color: colors.text, fontFamily: Fonts.sans }]}>
                    12ヶ月プラン
                  </Text>
                  <Text style={[styles.planSubtext, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                    月額 {getMonthlyEquivalent()} 相当
                  </Text>
                </View>
              </View>
              <View style={styles.planPriceContainer}>
                <Text style={[styles.planPrice, { color: colors.text, fontFamily: Fonts.mono }]}>
                  {getPrice('yearly')}
                </Text>
                <Text style={[styles.planPeriod, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  /年
                </Text>
              </View>
            </View>
          </Pressable>

          {/* Monthly Plan */}
          <Pressable
            onPress={() => setSelectedPlan('monthly')}
            style={({ pressed }) => [
              styles.planCard,
              {
                backgroundColor: colors.card,
                borderColor: selectedPlan === 'monthly' ? colors.primary : 'rgba(255, 255, 255, 0.05)',
                borderWidth: selectedPlan === 'monthly' ? 2 : 1,
              },
              selectedPlan === 'monthly' && Shadows.lg,
              pressed && { transform: [{ scale: 0.98 }] },
            ]}
          >
            <View style={styles.planContent}>
              <View style={styles.planLeft}>
                <View style={[styles.planRadio, { borderColor: selectedPlan === 'monthly' ? colors.primary : colors.border }]}>
                  {selectedPlan === 'monthly' && (
                    <View style={[styles.planRadioInner, { backgroundColor: colors.primary }]} />
                  )}
                </View>
                <View>
                  <Text style={[styles.planName, { color: colors.text, fontFamily: Fonts.sans }]}>
                    月額プラン
                  </Text>
                  <Text style={[styles.planSubtext, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                    まずは1ヶ月から
                  </Text>
                </View>
              </View>
              <View style={styles.planPriceContainer}>
                <Text style={[styles.planPrice, { color: colors.text, fontFamily: Fonts.mono }]}>
                  {getPrice('monthly')}
                </Text>
                <Text style={[styles.planPeriod, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  /月
                </Text>
              </View>
            </View>
          </Pressable>

          {/* Lifetime Plan */}
          {lifetimePackage && (
            <Pressable
              onPress={() => setSelectedPlan('lifetime')}
              style={({ pressed }) => [
                styles.planCard,
                {
                  backgroundColor: colors.card,
                  borderColor: selectedPlan === 'lifetime' ? colors.primary : 'rgba(255, 255, 255, 0.05)',
                  borderWidth: selectedPlan === 'lifetime' ? 2 : 1,
                },
                selectedPlan === 'lifetime' && Shadows.lg,
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              {selectedPlan === 'lifetime' && (
                <View style={[styles.planBadge, { backgroundColor: '#A78BFA' }]}>
                  <Text style={[styles.planBadgeText, { fontFamily: Fonts.sans }]}>
                    永久ライセンス
                  </Text>
                </View>
              )}
              <View style={styles.planContent}>
                <View style={styles.planLeft}>
                  <View style={[styles.planRadio, { borderColor: selectedPlan === 'lifetime' ? colors.primary : colors.border }]}>
                    {selectedPlan === 'lifetime' && (
                      <View style={[styles.planRadioInner, { backgroundColor: colors.primary }]} />
                    )}
                  </View>
                  <View>
                    <Text style={[styles.planName, { color: colors.text, fontFamily: Fonts.sans }]}>
                      買い切りプラン
                    </Text>
                    <Text style={[styles.planSubtext, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                      一度の支払いで永久利用
                    </Text>
                  </View>
                </View>
                <View style={styles.planPriceContainer}>
                  <Text style={[styles.planPrice, { color: colors.text, fontFamily: Fonts.mono }]}>
                    {getPrice('lifetime')}
                  </Text>
                </View>
              </View>
            </Pressable>
          )}
        </Animated.View>

        {/* Subscribe Button */}
        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <Pressable
            onPress={handleSubscribe}
            disabled={isPurchasing}
            style={({ pressed }) => [
              styles.subscribeButton,
              { backgroundColor: colors.primary },
              pressed && { transform: [{ scale: 0.95 }], opacity: 0.9 },
              isPurchasing && { opacity: 0.7 },
            ]}
          >
            {isPurchasing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="sparkles" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={[styles.subscribeButtonText, { fontFamily: Fonts.sans }]}>
                  プレミアムを始める
                </Text>
              </>
            )}
          </Pressable>
          <Text style={[styles.trialText, { color: colors.textTertiary, fontFamily: Fonts.sans }]}>
            7日間の無料トライアル後、自動的に更新されます。
          </Text>
        </Animated.View>

        {/* Features Section */}
        <Animated.View entering={FadeInDown.delay(400).duration(400)} style={styles.featuresSection}>
          <Text style={[styles.featuresTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
            プレミアム特典
          </Text>
          <View style={styles.featuresContainer}>
            <FeatureItem
              icon="ban"
              iconColor="#34D399"
              iconBgColor="rgba(52, 211, 153, 0.15)"
              title="広告を完全に非表示"
              description="推しに集中するために、すべての広告を取り除きます。"
            />
            <FeatureItem
              icon="color-palette"
              iconColor="#A78BFA"
              iconBgColor="rgba(167, 139, 250, 0.15)"
              title="限定デザイン・テーマ"
              description="アプリのカラーやアイコンを自由にカスタマイズ。"
            />
            <FeatureItem
              icon="stats-chart"
              iconColor={colors.primary}
              iconBgColor={colors.primary + '15'}
              title="詳細な推し活レポート"
              description="支出や活動時間をグラフィカルに可視化・分析。"
            />
            <FeatureItem
              icon="cloud-upload"
              iconColor="#60A5FA"
              iconBgColor="rgba(96, 165, 250, 0.15)"
              title="無制限のクラウド同期"
              description="複数のデバイス間で、すべてのデータをリアルタイム同期。"
            />
          </View>
        </Animated.View>

        {/* Info Section */}
        <Animated.View entering={FadeInDown.delay(500).duration(400)} style={styles.infoSection}>
          <View style={[styles.infoCard, { backgroundColor: colors.card + '80' }]}>
            <View style={styles.infoHeader}>
              <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
              <Text style={[styles.infoTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
                定期購読の解除について
              </Text>
            </View>
            <Text style={[styles.infoText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              購読はApp Storeのアカウント設定からいつでも解除できます。更新日の24時間前までに解除しない限り、自動的に更新されます。詳しい手順は「設定 {'>'} Apple ID {'>'} サブスクリプション」からご確認いただけます。
            </Text>
          </View>

          {/* Legal Links */}
          <View style={styles.legalLinks}>
            <Pressable onPress={handleOpenTerms}>
              <Text style={[styles.legalLink, { color: colors.textTertiary, fontFamily: Fonts.sans }]}>
                利用規約
              </Text>
            </Pressable>
            <Pressable onPress={handleOpenPrivacyPolicy}>
              <Text style={[styles.legalLink, { color: colors.textTertiary, fontFamily: Fonts.sans }]}>
                プライバシーポリシー
              </Text>
            </Pressable>
            <Pressable
              onPress={handleRestore}
              disabled={isRestoring}
            >
              <Text style={[styles.legalLink, { color: colors.textTertiary, fontFamily: Fonts.sans }]}>
                {isRestoring ? '復元中...' : '購入の復元'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: Spacing.md,
    fontSize: 14,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: Spacing.md,
    borderRadius: 12,
    marginBottom: Spacing.md,
  },
  errorText: {
    fontSize: 13,
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    zIndex: 10,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  premiumBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  // Compact Hero Section
  heroSection: {
    marginBottom: Spacing.lg,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatarGlow: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 999,
    opacity: 0.5,
  },
  avatarBorder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    padding: 3,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
  },
  heroTextContainer: {
    flex: 1,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '700',
    lineHeight: 28,
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 14,
  },
  // Plans Section
  plansSection: {
    gap: 12,
    marginBottom: Spacing.lg,
  },
  plansTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 4,
    marginLeft: Spacing.xs,
  },
  planCard: {
    padding: Spacing.md,
    borderRadius: 20,
    position: 'relative',
    overflow: 'visible',
  },
  planBadge: {
    position: 'absolute',
    top: 0,
    right: Spacing.md,
    transform: [{ translateY: -12 }],
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  planContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  planRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planRadioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  planName: {
    fontSize: 16,
    fontWeight: '700',
  },
  planSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
  planPriceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  planPrice: {
    fontSize: 22,
    fontWeight: '700',
  },
  planPeriod: {
    fontSize: 12,
    marginLeft: 4,
  },
  // Subscribe Button
  subscribeButton: {
    flexDirection: 'row',
    paddingVertical: 16,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF4D8D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    minHeight: 56,
  },
  subscribeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  trialText: {
    fontSize: 10,
    textAlign: 'center',
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  // Features Section
  featuresSection: {
    marginBottom: Spacing.lg,
  },
  featuresTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  featuresContainer: {
    gap: Spacing.sm,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  // Info Section
  infoSection: {
    gap: Spacing.md,
  },
  infoCard: {
    padding: Spacing.md,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  infoText: {
    fontSize: 10,
    lineHeight: 16,
  },
  legalLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  legalLink: {
    fontSize: 10,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
});
