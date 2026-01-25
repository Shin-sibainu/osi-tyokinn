import { StyleSheet, View, Text, ScrollView, Pressable, Alert, Platform, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RevenueCatUI from 'react-native-purchases-ui';
import Constants from 'expo-constants';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useOnboarding } from '@/hooks/use-onboarding';
import { useIsPro } from '@/hooks/use-subscription';
import { useBackup } from '@/hooks/use-backup';
import { useAuth } from '@/contexts/auth-context';
import { useSelectedOshiContext } from '@/contexts/selected-oshi-context';
import { Spacing, Typography, Fonts, BorderRadius, Shadows } from '@/constants/theme';

// 開発モードかどうか
const IS_DEV = __DEV__;

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgColor: string;
  title: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showArrow?: boolean;
}

function SettingItem({
  icon,
  iconColor,
  iconBgColor,
  title,
  onPress,
  rightElement,
  showArrow = true,
}: SettingItemProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingItem,
        pressed && { backgroundColor: 'rgba(255, 255, 255, 0.05)' },
      ]}
    >
      <View style={styles.settingItemLeft}>
        <View style={[styles.settingIcon, { backgroundColor: iconBgColor }]}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <Text style={[styles.settingTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
          {title}
        </Text>
      </View>
      {rightElement || (showArrow && (
        <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
      ))}
    </Pressable>
  );
}

function SettingDivider() {
  return <View style={styles.divider} />;
}

export default function SettingsScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { resetOnboarding } = useOnboarding();
  const { isPro, isLoading: isLoadingPro } = useIsPro();
  const { user, isAuthenticated, signUpWithEmail, signOut, signInWithEmail } = useAuth();
  const { status: backupStatus, info: backupInfo, backup, restore, loading: backupLoading } = useBackup();
  const { selectedOshi, oshis } = useSelectedOshiContext();
  const [showCustomerCenter, setShowCustomerCenter] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLinking, setIsLinking] = useState(false);
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // タブがフォーカスされたときにコンテンツを表示
  useFocusEffect(
    useCallback(() => {
      setIsReady(true);
      return () => setIsReady(false);
    }, [])
  );

  const handleOpenPaywall = () => {
    router.push('/paywall');
  };

  const handleOpenTheme = () => {
    router.push('/theme');
  };

  const handleOpenPrivacy = () => {
    router.push('/privacy');
  };

  const handleOpenFAQ = () => {
    router.push('/faq');
  };

  const handleOpenTerms = () => {
    router.push('/terms');
  };

  const handleOpenCustomerCenter = () => {
    if (Platform.OS !== 'web') {
      setShowCustomerCenter(true);
    }
  };

  const handleResetOnboarding = () => {
    Alert.alert(
      'オンボーディングを再表示',
      'アプリを再起動するとオンボーディングが再度表示されます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: 'リセット',
          style: 'destructive',
          onPress: async () => {
            await resetOnboarding();
            router.replace('/onboarding');
          },
        },
      ]
    );
  };

  // クラウドバックアップ
  const handleBackup = () => {
    Alert.alert(
      'クラウドにバックアップ',
      '現在のデータをクラウドにバックアップします。既存のバックアップは上書きされます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: 'バックアップ',
          onPress: async () => {
            const result = await backup();
            if (result.success) {
              Alert.alert(
                '✅ バックアップ完了',
                `推し: ${result.stats?.oshis || 0}件\n目標: ${result.stats?.goals || 0}件\n貯金記録: ${result.stats?.savingsRecords || 0}件`
              );
            } else {
              Alert.alert('エラー', result.message);
            }
          },
        },
      ]
    );
  };

  // クラウドから復元
  const handleRestore = () => {
    Alert.alert(
      '⚠️ クラウドから復元',
      '現在のローカルデータは削除され、クラウドのバックアップデータで上書きされます。この操作は取り消せません。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '復元',
          style: 'destructive',
          onPress: async () => {
            const result = await restore();
            if (result.success) {
              Alert.alert(
                '✅ 復元完了',
                `推し: ${result.stats?.oshis || 0}件\n目標: ${result.stats?.goals || 0}件\n貯金記録: ${result.stats?.savingsRecords || 0}件\n\nアプリを再起動してください。`
              );
            } else {
              Alert.alert('エラー', result.message);
            }
          },
        },
      ]
    );
  };

  // 最後のバックアップ日時をフォーマット
  const formatBackupDate = (dateString: string | null) => {
    if (!dateString) return 'なし';
    const date = new Date(dateString);
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // アカウント登録/ログイン
  const handleAccountAction = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('エラー', 'メールアドレスとパスワードを入力してください');
      return;
    }

    if (password.length < 6) {
      Alert.alert('エラー', 'パスワードは6文字以上で入力してください');
      return;
    }

    setIsLinking(true);
    
    let error;
    if (isLoginMode) {
      // ログイン
      const result = await signInWithEmail(email.trim(), password);
      error = result.error;
    } else {
      // 新規登録
      const result = await signUpWithEmail(email.trim(), password);
      error = result.error;
      if (!error) {
        Alert.alert(
          'メール確認',
          '確認メールを送信しました。メール内のリンクをクリックして登録を完了してください。',
          [{ text: 'OK' }]
        );
      }
    }
    
    setIsLinking(false);

    if (error) {
      Alert.alert('エラー', error.message || (isLoginMode ? 'ログインに失敗しました' : 'アカウント登録に失敗しました'));
    } else {
      setShowAccountModal(false);
      setEmail('');
      setPassword('');
    }
  };

  // ログアウト
  const handleLogout = () => {
    Alert.alert(
      'ログアウト',
      'ログアウトしますか？ローカルデータはそのまま残ります。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: 'ログアウト',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]
    );
  };

  // アカウント設定を開く
  const handleOpenAccountSettings = () => {
    if (!isAuthenticated) {
      setShowAccountModal(true);
    } else {
      // 登録済みユーザーの場合はアカウント情報を表示
      Alert.alert(
        'アカウント情報',
        `メール: ${user?.email}\n\nアカウントを変更する場合はログアウトしてください。`,
        [{ text: 'OK' }]
      );
    }
  };

  // === デバッグ用機能 ===
  const handleClearAllData = () => {
    Alert.alert(
      '⚠️ 全データを削除',
      '貯金記録、目標、推し情報など全てのデータが削除されます。この操作は取り消せません。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '全て削除',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              Alert.alert('完了', '全データを削除しました。アプリを再起動してください。');
            } catch (error) {
              Alert.alert('エラー', 'データの削除に失敗しました');
            }
          },
        },
      ]
    );
  };

  const handleShowStorageKeys = async () => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const data: Record<string, string> = {};
      for (const key of keys) {
        const value = await AsyncStorage.getItem(key);
        data[key] = value ? (value.length > 50 ? value.substring(0, 50) + '...' : value) : 'null';
      }
      Alert.alert(
        '📦 Storage Keys',
        keys.length > 0
          ? keys.map(k => `• ${k}`).join('\n')
          : 'データなし',
        [{ text: 'OK' }]
      );
      if (IS_DEV) console.log('AsyncStorage Data:', data);
    } catch (error) {
      Alert.alert('エラー', 'ストレージの読み取りに失敗しました');
    }
  };

  const handleAddDummyData = async () => {
    Alert.alert(
      '🎭 ダミーデータを追加',
      'テスト用のダミーデータを追加します。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '追加',
          onPress: async () => {
            try {
              // ダミー目標データ
              const dummyGoals = [
                {
                  id: 'goal_dummy_1',
                  title: '推し活貯金',
                  target_amount: 1000000,
                  current_amount: 15000,
                  deadline: '2026-12-31',
                  created_at: new Date().toISOString(),
                },
              ];
              
              // ダミー貯金記録
              const dummySavings = [
                { id: 's1', goal_id: 'goal_dummy_1', amount: 1000, memo: '配信', date: '2026-01-01' },
                { id: 's2', goal_id: 'goal_dummy_1', amount: 5000, memo: '歌みた', date: '2026-01-03' },
                { id: 's3', goal_id: 'goal_dummy_1', amount: 1000, memo: 'コラボ配信', date: '2026-01-05' },
                { id: 's4', goal_id: 'goal_dummy_1', amount: 3000, memo: 'グッズ購入我慢', date: '2026-01-08' },
                { id: 's5', goal_id: 'goal_dummy_1', amount: 5000, memo: '新衣装', date: '2026-01-10' },
              ];

              await AsyncStorage.setItem('goals', JSON.stringify(dummyGoals));
              await AsyncStorage.setItem('savings', JSON.stringify(dummySavings));
              await AsyncStorage.setItem('onboarding_completed', 'true');
              
              Alert.alert('完了', 'ダミーデータを追加しました。ホーム画面を確認してください。');
            } catch (error) {
              Alert.alert('エラー', 'ダミーデータの追加に失敗しました');
            }
          },
        },
      ]
    );
  };

  const handleResetSpecificKey = (key: string, label: string) => {
    Alert.alert(
      `${label}をリセット`,
      `${label}のデータを削除しますか？`,
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem(key);
              Alert.alert('完了', `${label}を削除しました。`);
            } catch (error) {
              Alert.alert('エラー', '削除に失敗しました');
            }
          },
        },
      ]
    );
  };

  // Show Customer Center modal
  if (showCustomerCenter && Platform.OS !== 'web') {
    return (
      <RevenueCatUI.CustomerCenter
        onDismiss={() => setShowCustomerCenter(false)}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header with gradient background */}
      <LinearGradient
        colors={[colors.card + '80', colors.background]}
        style={[styles.header, { paddingTop: insets.top + Spacing.md }]}
      >
        <Text style={[styles.headerTitleFull, { color: colors.text, fontFamily: Fonts.sans }]}>
          設定
        </Text>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 100,
          paddingHorizontal: Spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Oshi Card */}
        <Animated.View entering={FadeIn.duration(300)}>
          {selectedOshi ? (
            <Pressable
              onPress={() => router.push(`/oshi/${selectedOshi.id}`)}
              style={({ pressed }) => [
                styles.profileCard,
                { backgroundColor: colors.card },
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              {/* Decorative circle */}
              <View style={[styles.decorativeCircle, { backgroundColor: (selectedOshi.color || colors.primary) + '10' }]} />
              
              {/* Avatar */}
              <View style={[styles.avatarContainer, { borderColor: selectedOshi.color || colors.primary }]}>
                {selectedOshi.image_url ? (
                  <Image
                    source={{ uri: selectedOshi.image_url }}
                    style={styles.avatar}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.avatarPlaceholder, { backgroundColor: selectedOshi.color || colors.primary }]}>
                    <Ionicons name="heart" size={32} color="#FFFFFF" />
                  </View>
                )}
              </View>

              {/* Oshi Info */}
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: colors.text, fontFamily: Fonts.sans }]}>
                  {selectedOshi.name}
                </Text>
                <Text style={[styles.userLevel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  {selectedOshi.category || '推し'}
                </Text>
                {isPro ? (
                  <View style={[styles.proBadge, { backgroundColor: colors.primary + '20' }]}>
                    <Ionicons name="diamond" size={12} color={colors.primary} />
                    <Text style={[styles.proBadgeText, { color: colors.primary, fontFamily: Fonts.sans }]}>
                      PREMIUM
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.freeBadge, { backgroundColor: colors.backgroundSecondary }]}>
                    <Text style={[styles.freeBadgeText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                      FREE PLAN
                    </Text>
                  </View>
                )}
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </Pressable>
          ) : (
            <Pressable
              onPress={() => router.push('/oshi/create')}
              style={({ pressed }) => [
                styles.profileCard,
                { backgroundColor: colors.card },
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              {/* Decorative circle */}
              <View style={[styles.decorativeCircle, { backgroundColor: colors.primary + '10' }]} />
              
              {/* Add Icon */}
              <View style={[styles.avatarContainer, { borderColor: colors.primary, borderStyle: 'dashed' }]}>
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="add" size={32} color={colors.primary} />
                </View>
              </View>

              {/* CTA */}
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: colors.text, fontFamily: Fonts.sans }]}>
                  推しを登録しよう
                </Text>
                <Text style={[styles.userLevel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  タップして最初の推しを追加
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
            </Pressable>
          )}
        </Animated.View>

        {/* Premium Upgrade Banner or Premium Status */}
        <Animated.View entering={FadeIn.duration(300)}>
          {isPro ? (
            /* Premium member - Show subscription management */
            <Pressable
              onPress={handleOpenCustomerCenter}
              style={({ pressed }) => [
                pressed && { transform: [{ scale: 0.98 }], opacity: 0.95 },
              ]}
            >
              <LinearGradient
                colors={['#A78BFA', '#8B5CF6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.premiumBanner}
              >
                {/* Background decoration */}
                <View style={styles.premiumBannerBg}>
                  <Ionicons name="diamond" size={80} color="rgba(255,255,255,0.1)" />
                </View>
                
                <View style={styles.premiumBannerContent}>
                  <View style={styles.premiumBannerLeft}>
                    <View style={styles.premiumBannerIcon}>
                      <Ionicons name="diamond" size={24} color="#FFFFFF" />
                    </View>
                    <View style={styles.premiumBannerText}>
                      <Text style={[styles.premiumBannerTitle, { fontFamily: Fonts.sans }]}>
                        プレミアム会員
                      </Text>
                      <Text style={[styles.premiumBannerSubtitle, { fontFamily: Fonts.sans }]}>
                        タップしてサブスクリプションを管理
                      </Text>
                    </View>
                  </View>
                  <View style={styles.premiumBannerArrow}>
                    <Ionicons name="settings" size={24} color="#FFFFFF" />
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          ) : (
            /* Free user - Show upgrade banner */
            <Pressable
              onPress={handleOpenPaywall}
              style={({ pressed }) => [
                pressed && { transform: [{ scale: 0.98 }], opacity: 0.95 },
              ]}
            >
              <LinearGradient
                colors={[colors.primary, '#A78BFA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.premiumBanner}
              >
                {/* Background decoration */}
                <View style={styles.premiumBannerBg}>
                  <Ionicons name="sparkles" size={80} color="rgba(255,255,255,0.1)" />
                </View>
                
                <View style={styles.premiumBannerContent}>
                  <View style={styles.premiumBannerLeft}>
                    <View style={styles.premiumBannerIcon}>
                      <Ionicons name="diamond" size={24} color="#FFFFFF" />
                    </View>
                    <View style={styles.premiumBannerText}>
                      <Text style={[styles.premiumBannerTitle, { fontFamily: Fonts.sans }]}>
                        プレミアムにアップグレード
                      </Text>
                      <Text style={[styles.premiumBannerSubtitle, { fontFamily: Fonts.sans }]}>
                        広告なし・限定テーマ・詳細レポート
                      </Text>
                    </View>
                  </View>
                  <View style={styles.premiumBannerArrow}>
                    <Ionicons name="chevron-forward" size={24} color="#FFFFFF" />
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          )}
        </Animated.View>

        {/* Account Section - バックアップ用 */}
        {isPro && (
          <Animated.View entering={FadeIn.duration(300)}>
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                バックアップアカウント
              </Text>
              <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
                <SettingItem
                  icon={!isAuthenticated ? "cloud-upload" : "checkmark-circle"}
                  iconColor={!isAuthenticated ? "#60A5FA" : "#34D399"}
                  iconBgColor={!isAuthenticated ? "rgba(96, 165, 250, 0.15)" : "rgba(52, 211, 153, 0.15)"}
                  title={!isAuthenticated ? "アカウント登録（バックアップ用）" : "アカウント連携済み"}
                  onPress={handleOpenAccountSettings}
                  rightElement={
                    !isAuthenticated ? (
                      <View style={[styles.accountBadge, { backgroundColor: '#60A5FA20' }]}>
                        <Text style={[styles.accountBadgeText, { color: '#60A5FA' }]}>未登録</Text>
                      </View>
                    ) : (
                      <View style={[styles.accountBadge, { backgroundColor: '#34D39920' }]}>
                        <Text style={[styles.accountBadgeText, { color: '#34D399' }]}>登録済み</Text>
                      </View>
                    )
                  }
                />
              </View>
            </View>
          </Animated.View>
        )}

        {/* App Settings Section */}
        <Animated.View entering={FadeIn.duration(300)}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              アプリ設定
            </Text>
            <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
              <SettingItem
                icon="eye"
                iconColor="#22c55e"
                iconBgColor="rgba(34, 197, 94, 0.15)"
                title="プライバシー設定"
                onPress={handleOpenPrivacy}
              />
              <SettingDivider />
              <SettingItem
                icon="color-palette"
                iconColor="#3b82f6"
                iconBgColor="rgba(59, 130, 246, 0.15)"
                title="テーマカラー"
                onPress={handleOpenTheme}
                rightElement={
                  <View style={styles.themeColorRight}>
                    <View style={[styles.themeColorDot, { backgroundColor: colors.primary }]} />
                    <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
                  </View>
                }
              />
            </View>
          </View>
        </Animated.View>

        {/* Backup Section - Premium only */}
        {isPro && (
          <Animated.View entering={FadeIn.duration(300)}>
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                データバックアップ
              </Text>
              <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
                {/* 認証状態によって表示を変える */}
                {!isAuthenticated ? (
                  // 未認証の場合：アカウント登録を促す
                  <View style={styles.backupInfoContainer}>
                    <View style={styles.backupNotAuthContainer}>
                      <Ionicons name="lock-closed" size={24} color={colors.textSecondary} />
                      <Text style={[styles.backupNotAuthText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                        クラウドバックアップを利用するには{'\n'}アカウント登録が必要です
                      </Text>
                      <Pressable
                        onPress={() => setShowAccountModal(true)}
                        style={({ pressed }) => [
                          styles.backupAuthButton,
                          { backgroundColor: colors.primary },
                          pressed && { opacity: 0.8 },
                        ]}
                      >
                        <Text style={[styles.backupAuthButtonText, { fontFamily: Fonts.sans }]}>
                          アカウントを登録
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  // 認証済みの場合：バックアップ機能を表示
                  <>
                    <View style={styles.backupInfoContainer}>
                      <View style={styles.backupInfoRow}>
                        <Ionicons name="cloud-done" size={16} color={colors.textSecondary} />
                        <Text style={[styles.backupInfoLabel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                          最後のバックアップ
                        </Text>
                        <Text style={[styles.backupInfoValue, { color: colors.text, fontFamily: Fonts.sans }]}>
                          {formatBackupDate(backupInfo?.lastBackupAt || null)}
                        </Text>
                      </View>
                      {backupInfo?.hasCloudData && backupInfo.cloudStats && (
                        <View style={styles.backupInfoRow}>
                          <Ionicons name="server" size={16} color={colors.textSecondary} />
                          <Text style={[styles.backupInfoLabel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                            クラウドデータ
                          </Text>
                          <Text style={[styles.backupInfoValue, { color: colors.text, fontFamily: Fonts.sans }]}>
                            推し{backupInfo.cloudStats.oshis} / 目標{backupInfo.cloudStats.goals} / 記録{backupInfo.cloudStats.savingsRecords}
                          </Text>
                        </View>
                      )}
                    </View>
                    <SettingDivider />
                    <SettingItem
                      icon="cloud-upload"
                      iconColor="#22c55e"
                      iconBgColor="rgba(34, 197, 94, 0.15)"
                      title="クラウドにバックアップ"
                      onPress={handleBackup}
                      rightElement={
                        backupStatus === 'backing_up' ? (
                          <ActivityIndicator size="small" color={colors.primary} />
                        ) : undefined
                      }
                    />
                    <SettingDivider />
                    <SettingItem
                      icon="cloud-download"
                      iconColor="#3b82f6"
                      iconBgColor="rgba(59, 130, 246, 0.15)"
                      title="クラウドから復元"
                      onPress={handleRestore}
                      rightElement={
                        backupStatus === 'restoring' ? (
                          <ActivityIndicator size="small" color={colors.primary} />
                        ) : !backupInfo?.hasCloudData ? (
                          <Text style={[styles.backupDisabledText, { color: colors.textTertiary }]}>
                            データなし
                          </Text>
                        ) : undefined
                      }
                    />
                  </>
                )}
              </View>
            </View>
          </Animated.View>
        )}

        {/* Other Section */}
        <Animated.View entering={FadeIn.duration(300)}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              その他
            </Text>
            <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
              <SettingItem
                icon="help-circle"
                iconColor={colors.textSecondary}
                iconBgColor={colors.backgroundSecondary}
                title="よくある質問・ヘルプ"
                onPress={handleOpenFAQ}
              />
              <SettingDivider />
              <SettingItem
                icon="document-text"
                iconColor={colors.textSecondary}
                iconBgColor={colors.backgroundSecondary}
                title="利用規約"
                onPress={handleOpenTerms}
              />
            </View>
          </View>
        </Animated.View>

        {/* Debug Section - 開発モードのみ表示 */}
        {IS_DEV && (
          <Animated.View entering={FadeIn.duration(300)}>
            <View style={styles.section}>
              <View style={styles.debugTitleRow}>
                <Text style={[styles.sectionTitle, { color: '#f59e0b', fontFamily: Fonts.sans }]}>
                  🛠️ デバッグ（開発用）
                </Text>
                <View style={[styles.devBadge, { backgroundColor: '#f59e0b' }]}>
                  <Text style={styles.devBadgeText}>DEV</Text>
                </View>
              </View>
              <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: '#f59e0b30' }]}>
                <SettingItem
                  icon="refresh-circle"
                  iconColor="#60A5FA"
                  iconBgColor="rgba(96, 165, 250, 0.15)"
                  title="オンボーディングをリセット"
                  onPress={handleResetOnboarding}
                />
                <SettingDivider />
                <SettingItem
                  icon="add-circle"
                  iconColor="#34D399"
                  iconBgColor="rgba(52, 211, 153, 0.15)"
                  title="ダミーデータを追加"
                  onPress={handleAddDummyData}
                />
                <SettingDivider />
                <SettingItem
                  icon="list"
                  iconColor="#A78BFA"
                  iconBgColor="rgba(167, 139, 250, 0.15)"
                  title="ストレージキーを表示"
                  onPress={handleShowStorageKeys}
                />
                <SettingDivider />
                <SettingItem
                  icon="flag"
                  iconColor="#FBBF24"
                  iconBgColor="rgba(251, 191, 36, 0.15)"
                  title="目標データをリセット"
                  onPress={() => handleResetSpecificKey('goals', '目標データ')}
                />
                <SettingDivider />
                <SettingItem
                  icon="wallet"
                  iconColor="#FBBF24"
                  iconBgColor="rgba(251, 191, 36, 0.15)"
                  title="貯金記録をリセット"
                  onPress={() => handleResetSpecificKey('savings', '貯金記録')}
                />
                <SettingDivider />
                <SettingItem
                  icon="trash"
                  iconColor="#EF4444"
                  iconBgColor="rgba(239, 68, 68, 0.15)"
                  title="全データを削除"
                  onPress={handleClearAllData}
                />
              </View>
            </View>
          </Animated.View>
        )}

        {/* Logout Button - 認証済みユーザーのみ表示 */}
        {isAuthenticated && (
          <Animated.View entering={FadeIn.duration(300)}>
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [
                styles.logoutButton,
                { borderColor: colors.error + '30', backgroundColor: colors.error + '08' },
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons name="log-out" size={20} color={colors.error} />
              <Text style={[styles.logoutText, { color: colors.error, fontFamily: Fonts.sans }]}>
                ログアウト
              </Text>
            </Pressable>
          </Animated.View>
        )}

        {/* Account Modal */}
        <Modal
          visible={showAccountModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowAccountModal(false)}
        >
          <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
            <View style={styles.modalHeader}>
              <Pressable onPress={() => setShowAccountModal(false)} style={styles.modalCloseButton}>
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
              <Text style={[styles.modalTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
                {isLoginMode ? 'ログイン' : 'アカウント登録'}
              </Text>
              <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled">
              <View style={styles.modalIcon}>
                <LinearGradient
                  colors={['#60A5FA', '#A78BFA']}
                  style={styles.modalIconGradient}
                >
                  <Ionicons name={isLoginMode ? "log-in" : "cloud-upload"} size={40} color="#FFFFFF" />
                </LinearGradient>
              </View>

              <Text style={[styles.modalDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                {isLoginMode 
                  ? '既存のアカウントでログインして、\nバックアップデータを復元できます。'
                  : 'アカウントを登録すると、\nクラウドバックアップが利用できます。'
                }
              </Text>

              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  メールアドレス
                </Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="example@email.com"
                  placeholderTextColor={colors.textTertiary}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!isLinking}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  パスワード（6文字以上）
                </Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textTertiary}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  editable={!isLinking}
                />
              </View>

              <Pressable
                onPress={handleAccountAction}
                disabled={isLinking}
                style={({ pressed }) => [
                  styles.linkButton,
                  { opacity: isLinking ? 0.7 : (pressed ? 0.9 : 1) },
                ]}
              >
                <LinearGradient
                  colors={['#60A5FA', '#A78BFA']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.linkButtonGradient}
                >
                  {isLinking ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name={isLoginMode ? "log-in" : "shield-checkmark"} size={20} color="#FFFFFF" />
                      <Text style={styles.linkButtonText}>
                        {isLoginMode ? 'ログイン' : 'アカウントを登録'}
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>

              {/* 切り替えボタン */}
              <Pressable
                onPress={() => setIsLoginMode(!isLoginMode)}
                style={styles.switchModeButton}
              >
                <Text style={[styles.switchModeText, { color: colors.primary, fontFamily: Fonts.sans }]}>
                  {isLoginMode ? '新規アカウントを作成' : '既存のアカウントでログイン'}
                </Text>
              </Pressable>

              <View style={[styles.noteCard, { backgroundColor: colors.card }]}>
                <Ionicons name="information-circle" size={20} color={colors.textSecondary} />
                <Text style={[styles.noteText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  {isLoginMode 
                    ? 'ログインすると、クラウドに保存された\nバックアップデータを復元できます。'
                    : 'アカウント登録後、クラウドへの\nバックアップが利用可能になります。'
                  }
                </Text>
              </View>
            </ScrollView>
          </View>
        </Modal>

        {/* Footer */}
        <Animated.View entering={FadeIn.duration(300)} style={styles.footer}>
          <Text style={[styles.versionText, { color: colors.textTertiary, fontFamily: Fonts.sans }]}>
            App Version {Constants.expoConfig?.version || '1.0.0'}
          </Text>
          <Text style={[styles.copyrightText, { color: colors.textTertiary + '80', fontFamily: Fonts.sans }]}>
            © 2024 Oshikatsu Tracker Inc.
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    gap: Spacing.md,
    zIndex: 10,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '700',
  },
  headerTitleFull: {
    fontSize: 28,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  // Profile Card
  profileCard: {
    borderRadius: 24,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    overflow: 'hidden',
    ...Shadows.lg,
  },
  decorativeCircle: {
    position: 'absolute',
    top: -32,
    right: -32,
    width: 128,
    height: 128,
    borderRadius: 64,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    padding: 4,
    zIndex: 10,
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
    gap: 4,
    zIndex: 10,
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
  },
  userLevel: {
    fontSize: 14,
  },
  freeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  freeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  proBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  proBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  // Premium Banner
  premiumBanner: {
    borderRadius: 24,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  premiumBannerBg: {
    position: 'absolute',
    top: -20,
    right: -20,
  },
  premiumBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  premiumBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  premiumBannerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumBannerText: {
    flex: 1,
  },
  premiumBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  premiumBannerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  premiumBannerArrow: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Section
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  sectionCard: {
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  // Setting Item
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginHorizontal: Spacing.md,
  },
  // Theme Color
  themeColorRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  // Logout
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: Spacing.md,
    borderRadius: 24,
    borderWidth: 1,
    marginTop: Spacing.md,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
  },
  // Debug Section
  debugTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  devBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  devBadgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '800',
  },
  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: 4,
  },
  versionText: {
    fontSize: 12,
  },
  copyrightText: {
    fontSize: 10,
  },
  // Account Badge
  accountBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  accountBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Modal
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalContent: {
    flex: 1,
    padding: Spacing.lg,
  },
  modalIcon: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalIconGradient: {
    width: 80,
    height: 80,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  inputContainer: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  input: {
    height: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
  },
  linkButton: {
    marginTop: Spacing.md,
    borderRadius: 16,
    overflow: 'hidden',
  },
  linkButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  linkButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: Spacing.xl,
    padding: 16,
    borderRadius: 12,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 20,
    flex: 1,
  },
  switchModeButton: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    marginTop: Spacing.sm,
  },
  switchModeText: {
    fontSize: 15,
    fontWeight: '500',
  },
  // Backup Section
  backupInfoContainer: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  backupInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backupInfoLabel: {
    fontSize: 13,
    flex: 1,
  },
  backupInfoValue: {
    fontSize: 13,
    fontWeight: '500',
  },
  backupDisabledText: {
    fontSize: 12,
  },
  backupNotAuthContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  backupNotAuthText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
  },
  backupAuthButton: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  backupAuthButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
