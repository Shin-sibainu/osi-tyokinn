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

const TERMS_SECTIONS = [
  {
    title: '第1条（適用）',
    content: `本利用規約（以下「本規約」といいます）は、推し貯金アプリ（以下「本アプリ」といいます）の利用条件を定めるものです。ユーザーの皆様には、本規約に従って本アプリをご利用いただきます。`,
  },
  {
    title: '第2条（利用登録）',
    content: `1. 本アプリの利用を希望する方は、本規約に同意の上、当社の定める方法によって利用登録を申請することができます。
2. 当社は、利用登録の申請者に以下の事由があると判断した場合、利用登録の申請を承認しないことがあります。
  - 虚偽の事項を届け出た場合
  - 本規約に違反したことがある者からの申請である場合
  - その他、当社が利用登録を相当でないと判断した場合`,
  },
  {
    title: '第3条（ユーザーIDおよびパスワードの管理）',
    content: `1. ユーザーは、自己の責任において、本アプリのユーザーIDおよびパスワードを適切に管理するものとします。
2. ユーザーは、いかなる場合にも、ユーザーIDおよびパスワードを第三者に譲渡または貸与することはできません。
3. ユーザーIDとパスワードの組み合わせが登録情報と一致してログインされた場合には、そのユーザーIDを登録しているユーザー自身による利用とみなします。`,
  },
  {
    title: '第4条（禁止事項）',
    content: `ユーザーは、本アプリの利用にあたり、以下の行為をしてはなりません。

1. 法令または公序良俗に違反する行為
2. 犯罪行為に関連する行為
3. 当社、本アプリの他のユーザー、または第三者のサーバーまたはネットワークの機能を破壊したり、妨害したりする行為
4. 本アプリの運営を妨害するおそれのある行為
5. 他のユーザーに関する個人情報等を収集または蓄積する行為
6. 不正アクセスをし、またはこれを試みる行為
7. 他のユーザーに成りすます行為
8. 当社のサービスに関連して、反社会的勢力に対して直接または間接に利益を供与する行為
9. その他、当社が不適切と判断する行為`,
  },
  {
    title: '第5条（本アプリの提供の停止等）',
    content: `1. 当社は、以下のいずれかの事由があると判断した場合、ユーザーに事前に通知することなく本アプリの全部または一部の提供を停止または中断することができるものとします。
  - 本アプリにかかるコンピュータシステムの保守点検または更新を行う場合
  - 地震、落雷、火災、停電または天災などの不可抗力により、本アプリの提供が困難となった場合
  - コンピュータまたは通信回線等が事故により停止した場合
  - その他、当社が本アプリの提供が困難と判断した場合

2. 当社は、本アプリの提供の停止または中断により、ユーザーまたは第三者が被ったいかなる不利益または損害についても、一切の責任を負わないものとします。`,
  },
  {
    title: '第6条（有料サービス）',
    content: `1. 本アプリには、有料のプレミアム機能があります。
2. 有料サービスの利用料金は、App StoreまたはGoogle Playにて表示される価格に従います。
3. 有料サービスの解約は、各ストアの定める方法によって行うものとします。
4. 当社は、既に支払われた利用料金の返金には応じないものとします。ただし、法令に定めがある場合はこの限りではありません。`,
  },
  {
    title: '第7条（退会）',
    content: `ユーザーは、当社の定める手続により、本アプリから退会できるものとします。退会後、ユーザーのデータは当社の定める期間内に削除されます。`,
  },
  {
    title: '第8条（保証の否認および免責事項）',
    content: `1. 当社は、本アプリに事実上または法律上の瑕疵（安全性、信頼性、正確性、完全性、有効性、特定の目的への適合性、セキュリティなどに関する欠陥、エラーやバグ、権利侵害などを含みます）がないことを明示的にも黙示的にも保証しておりません。

2. 当社は、本アプリに起因してユーザーに生じたあらゆる損害について、当社の故意又は重過失による場合を除き、一切の責任を負いません。

3. 本アプリに関するユーザーと第三者との間の紛争については、ユーザーが自己の責任と費用で解決するものとし、当社は一切関与しません。`,
  },
  {
    title: '第9条（サービス内容の変更等）',
    content: `当社は、ユーザーに通知することなく、本アプリの内容を変更しまたは本アプリの提供を中止することができるものとし、これによってユーザーに生じた損害について一切の責任を負いません。`,
  },
  {
    title: '第10条（利用規約の変更）',
    content: `1. 当社は、必要と判断した場合には、ユーザーに通知することなくいつでも本規約を変更することができるものとします。
2. 当社が別途定める場合を除いて、変更後の利用規約は、本アプリ上に表示した時点より効力を生じるものとします。
3. 本規約の変更後、本アプリの利用を継続したユーザーは、変更後の規約に同意したものとみなします。`,
  },
  {
    title: '第11条（個人情報の取扱い）',
    content: `当社は、本アプリの利用によって取得する個人情報については、当社「プライバシーポリシー」に従い適切に取り扱うものとします。`,
  },
  {
    title: '第12条（準拠法・裁判管轄）',
    content: `1. 本規約の解釈にあたっては、日本法を準拠法とします。
2. 本アプリに関して紛争が生じた場合には、東京地方裁判所を第一審の専属的合意管轄裁判所とします。`,
  },
];

export default function TermsScreen() {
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
          利用規約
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
            <Ionicons name="document-text" size={32} color={colors.primary} />
            <Text style={[styles.headerCardTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              推し貯金 利用規約
            </Text>
            <Text style={[styles.headerCardDate, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              最終更新日: 2024年1月1日
            </Text>
          </View>
        </Animated.View>

        {/* Intro */}
        <Animated.View entering={FadeInDown.delay(50).duration(400)}>
          <Text style={[styles.introText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
            この利用規約（以下「本規約」）は、推し貯金アプリ（以下「当社」）が提供するサービスの利用条件を定めるものです。ユーザーの皆様には、本規約に同意いただいた上で、サービスをご利用いただきます。
          </Text>
        </Animated.View>

        {/* Sections */}
        {TERMS_SECTIONS.map((section, index) => (
          <Section
            key={index}
            title={section.title}
            content={section.content}
            index={index + 1}
          />
        ))}

        {/* Footer */}
        <Animated.View entering={FadeInDown.delay(TERMS_SECTIONS.length * 50 + 100).duration(400)}>
          <View style={[styles.footerCard, { backgroundColor: colors.card + '50' }]}>
            <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
            <Text style={[styles.footerText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              本規約に関するご質問は、アプリ内のお問い合わせからご連絡ください。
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
  headerCardTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginTop: Spacing.md,
    marginBottom: 4,
  },
  headerCardDate: {
    fontSize: 13,
  },
  // Intro
  introText: {
    fontSize: 14,
    lineHeight: 22,
    marginBottom: Spacing.lg,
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
