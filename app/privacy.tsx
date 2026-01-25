import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
  Alert,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts } from '@/constants/theme';

const PRIVACY_STORAGE_KEY = 'privacy_settings';

interface PrivacySettings {
  shareAnalytics: boolean;
  showAmountOnShare: boolean;
  hideGoalDetails: boolean;
}

const DEFAULT_SETTINGS: PrivacySettings = {
  shareAnalytics: true,
  showAmountOnShare: true,
  hideGoalDetails: false,
};

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgColor: string;
  title: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}

function SettingItem({
  icon,
  iconColor,
  iconBgColor,
  title,
  description,
  value,
  onValueChange,
}: SettingItemProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.settingItem}>
      <View style={styles.settingItemLeft}>
        <View style={[styles.settingIcon, { backgroundColor: iconBgColor }]}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <View style={styles.settingContent}>
          <Text style={[styles.settingTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
            {title}
          </Text>
          <Text style={[styles.settingDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
            {description}
          </Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

function SettingDivider() {
  return <View style={styles.divider} />;
}

export default function PrivacyScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [settings, setSettings] = useState<PrivacySettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  // 設定を読み込み
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const stored = await AsyncStorage.getItem(PRIVACY_STORAGE_KEY);
      if (stored) {
        setSettings(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load privacy settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveSettings = async (newSettings: PrivacySettings) => {
    try {
      await AsyncStorage.setItem(PRIVACY_STORAGE_KEY, JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
      Alert.alert('エラー', '設定の保存に失敗しました');
    }
  };

  const handleBack = () => {
    router.back();
  };

  const updateSetting = (key: keyof PrivacySettings, value: boolean) => {
    const newSettings = { ...settings, [key]: value };
    saveSettings(newSettings);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <LinearGradient
        colors={[colors.card + '80', colors.background]}
        style={[styles.header, { paddingTop: insets.top + Spacing.md }]}
      >
        <Pressable
          onPress={handleBack}
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: colors.card },
            pressed && { transform: [{ scale: 0.95 }] },
          ]}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
          プライバシー設定
        </Text>
        <View style={styles.headerSpacer} />
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingHorizontal: Spacing.md,
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Info Card */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <View style={[styles.infoCard, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
            <View style={styles.infoContent}>
              <Text style={[styles.infoTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
                あなたのデータは安全です
              </Text>
              <Text style={[styles.infoText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                貯金データはデバイス内に保存され、あなたの許可なく外部に送信されることはありません。
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Data Sharing Section */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              データ共有
            </Text>
            <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
              <SettingItem
                icon="analytics"
                iconColor="#60A5FA"
                iconBgColor="rgba(96, 165, 250, 0.15)"
                title="利用状況の分析"
                description="アプリの改善のため、匿名の利用データを送信します"
                value={settings.shareAnalytics}
                onValueChange={(value) => updateSetting('shareAnalytics', value)}
              />
            </View>
          </View>
        </Animated.View>

        {/* Display Settings Section */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              表示設定
            </Text>
            <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
              <SettingItem
                icon="share-social"
                iconColor="#34D399"
                iconBgColor="rgba(52, 211, 153, 0.15)"
                title="シェア時に金額を表示"
                description="SNSシェア時に貯金額を含めます"
                value={settings.showAmountOnShare}
                onValueChange={(value) => updateSetting('showAmountOnShare', value)}
              />
              <SettingDivider />
              <SettingItem
                icon="eye-off"
                iconColor="#A78BFA"
                iconBgColor="rgba(167, 139, 250, 0.15)"
                title="目標の詳細を隠す"
                description="ホーム画面で目標の詳細金額を非表示にします"
                value={settings.hideGoalDetails}
                onValueChange={(value) => updateSetting('hideGoalDetails', value)}
              />
            </View>
          </View>
        </Animated.View>

        {/* Data Management Section */}
        <Animated.View entering={FadeInDown.delay(300).duration(400)}>
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              データ管理
            </Text>
            <View style={[styles.sectionCard, { backgroundColor: colors.card }]}>
              <Pressable
                style={({ pressed }) => [
                  styles.actionItem,
                  pressed && { backgroundColor: 'rgba(255, 255, 255, 0.05)' },
                ]}
                onPress={() => {
                  Alert.alert(
                    'データの保存場所',
                    'すべてのデータはこのデバイス内に保存されています。クラウドバックアップを有効にしている場合は、Supabaseサーバーにも暗号化されて保存されます。',
                    [{ text: 'OK' }]
                  );
                }}
              >
                <View style={styles.settingItemLeft}>
                  <View style={[styles.settingIcon, { backgroundColor: 'rgba(251, 191, 36, 0.15)' }]}>
                    <Ionicons name="server" size={20} color="#FBBF24" />
                  </View>
                  <View style={styles.settingContent}>
                    <Text style={[styles.settingTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
                      データの保存場所
                    </Text>
                    <Text style={[styles.settingDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                      データがどこに保存されているか確認
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
              </Pressable>
            </View>
          </View>
        </Animated.View>

        {/* Footer Note */}
        <Animated.View entering={FadeInDown.delay(400).duration(400)}>
          <View style={[styles.footerNote, { backgroundColor: colors.card + '50' }]}>
            <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
            <Text style={[styles.footerText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              プライバシーに関するご質問は、アプリ内の「よくある質問」または公式サイトからお問い合わせください。
            </Text>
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
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  // Info Card
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: 20,
    marginBottom: Spacing.lg,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 20,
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
    borderRadius: 20,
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
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginHorizontal: Spacing.md,
  },
  // Action Item
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  // Footer
  footerNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  footerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
