import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts } from '@/constants/theme';

interface SectionProps {
  title: string;
  content: string;
  index: number;
}

function Section({ title, content, index }: SectionProps) {
  const colors = useThemeColors();

  return (
    <Animated.View entering={FadeInDown.delay(index * 50).duration(400)}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
          {title}
        </Text>
        <Text style={[styles.sectionContent, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
          {content}
        </Text>
      </View>
    </Animated.View>
  );
}

const PRIVACY_SECTIONS = [
  {
    title: '1. はじめに',
    content: `推し貯金アプリ（以下「当社」）は、ユーザーの皆様のプライバシーを尊重し、個人情報の保護に努めています。本プライバシーポリシーは、当社がどのように情報を収集、使用、保護するかについて説明しています。`,
  },
  {
    title: '2. 収集する情報',
    content: `当社は、以下の情報を収集する場合があります。

【アカウント情報】
- メールアドレス（クラウドバックアップ機能利用時）
- パスワード（暗号化して保存）

【利用データ】
- 貯金記録、目標設定などのアプリ内データ
- アプリの利用状況（匿名化されたアナリティクスデータ）

【デバイス情報】
- デバイスの種類、OSバージョン
- アプリのバージョン`,
  },
  {
    title: '3. 情報の利用目的',
    content: `収集した情報は、以下の目的で使用されます。

1. サービスの提供および改善
2. クラウドバックアップ機能の提供
3. ユーザーサポートの提供
4. アプリの利用状況の分析（匿名化データ）
5. 新機能やアップデートのお知らせ
6. 不正利用の防止`,
  },
  {
    title: '4. 情報の保存',
    content: `【ローカルデータ】
貯金記録や目標などのデータは、基本的にユーザーのデバイス内にのみ保存されます。

【クラウドデータ】
クラウドバックアップを有効にした場合、データは暗号化された状態でSupabaseサーバーに保存されます。サーバーは適切なセキュリティ対策が施された環境で運用されています。`,
  },
  {
    title: '5. 情報の共有',
    content: `当社は、以下の場合を除き、ユーザーの個人情報を第三者と共有することはありません。

1. ユーザーの同意がある場合
2. 法令に基づく開示請求があった場合
3. サービス提供に必要な業務委託先への開示（守秘義務契約を締結）
4. 当社の権利や財産を保護するために必要な場合`,
  },
  {
    title: '6. 第三者サービス',
    content: `本アプリでは、以下の第三者サービスを利用しています。

【RevenueCat】
- 目的：サブスクリプション管理
- 収集データ：購入履歴、デバイス識別子

【Supabase】
- 目的：クラウドバックアップ、認証
- 収集データ：メールアドレス、バックアップデータ

各サービスのプライバシーポリシーについては、それぞれの公式サイトをご確認ください。`,
  },
  {
    title: '7. データの削除',
    content: `ユーザーは、以下の方法でデータを削除できます。

【ローカルデータ】
アプリの設定画面から「全データを削除」を選択するか、アプリをアンインストールしてください。

【クラウドデータ】
アカウント削除をご希望の場合は、アプリ内のお問い合わせからご連絡ください。削除リクエストを受けてから30日以内に、すべてのクラウドデータを削除いたします。`,
  },
  {
    title: '8. セキュリティ',
    content: `当社は、ユーザーの情報を保護するために、以下のセキュリティ対策を実施しています。

1. データの暗号化（転送時および保存時）
2. 安全な認証システムの採用
3. 定期的なセキュリティ監査
4. アクセス権限の厳格な管理

ただし、インターネット上の通信は100%安全ではないため、完全なセキュリティを保証することはできません。`,
  },
  {
    title: '9. お子様のプライバシー',
    content: `本アプリは、13歳未満のお子様を対象としていません。13歳未満のお子様から意図的に個人情報を収集することはありません。13歳未満のお子様が個人情報を提供したことが判明した場合は、速やかに削除いたします。`,
  },
  {
    title: '10. プライバシーポリシーの変更',
    content: `当社は、必要に応じて本プライバシーポリシーを変更することがあります。重要な変更がある場合は、アプリ内通知またはメールでお知らせします。変更後も本アプリを継続して利用された場合、変更後のプライバシーポリシーに同意したものとみなします。`,
  },
  {
    title: '11. お問い合わせ',
    content: `本プライバシーポリシーに関するご質問やご意見は、以下の方法でお問い合わせください。

- アプリ内の「よくある質問」からお問い合わせ
- メール: shincodeinc@gmail.com

お問い合わせには、通常1〜2営業日以内にご返信いたします。`,
  },
];

export default function PrivacyPolicyScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    router.back();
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
          プライバシーポリシー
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
        {/* Header Card */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <View style={[styles.headerCard, { backgroundColor: colors.card }]}>
            <View style={[styles.headerIcon, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="shield-checkmark" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.headerCardTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              プライバシーポリシー
            </Text>
            <Text style={[styles.headerCardDate, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              最終更新日: 2024年1月1日
            </Text>
          </View>
        </Animated.View>

        {/* Quick Summary */}
        <Animated.View entering={FadeInDown.delay(50).duration(400)}>
          <View style={[styles.summaryCard, { backgroundColor: colors.primary + '10' }]}>
            <Text style={[styles.summaryTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              📋 概要
            </Text>
            <View style={styles.summaryList}>
              <View style={styles.summaryItem}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                <Text style={[styles.summaryText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  データは基本的にデバイス内に保存
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                <Text style={[styles.summaryText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  クラウドデータは暗号化して保護
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                <Text style={[styles.summaryText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  第三者への販売は一切行わない
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
                <Text style={[styles.summaryText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
                  いつでもデータの削除が可能
                </Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Sections */}
        {PRIVACY_SECTIONS.map((section, index) => (
          <Section
            key={index}
            title={section.title}
            content={section.content}
            index={index + 1}
          />
        ))}

        {/* Footer */}
        <Animated.View entering={FadeInDown.delay(PRIVACY_SECTIONS.length * 50 + 100).duration(400)}>
          <View style={[styles.footerCard, { backgroundColor: colors.card + '50' }]}>
            <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
            <Text style={[styles.footerText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              本ポリシーに関するご質問は、アプリ内のお問い合わせからご連絡ください。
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
  // Header Card
  headerCard: {
    alignItems: 'center',
    padding: Spacing.xl,
    borderRadius: 24,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  headerIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  headerCardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  headerCardDate: {
    fontSize: 13,
  },
  // Summary Card
  summaryCard: {
    padding: Spacing.lg,
    borderRadius: 20,
    marginBottom: Spacing.lg,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.md,
  },
  summaryList: {
    gap: 10,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryText: {
    fontSize: 14,
    flex: 1,
  },
  // Section
  section: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: Spacing.sm,
  },
  sectionContent: {
    fontSize: 14,
    lineHeight: 24,
  },
  // Footer
  footerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: Spacing.md,
    borderRadius: 12,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  footerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
});
