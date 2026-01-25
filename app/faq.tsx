import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Linking,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts } from '@/constants/theme';

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: 'basic' | 'savings' | 'premium' | 'account';
}

const FAQ_DATA: FAQItem[] = [
  // 基本的な使い方
  {
    id: '1',
    question: '推し貯金とは何ですか？',
    answer: '推し貯金は、推し活のための貯金を楽しく管理できるアプリです。ライブやグッズ購入など、推しのための目標を設定して、日々の貯金を記録できます。',
    category: 'basic',
  },
  {
    id: '2',
    question: 'どうやって貯金を記録しますか？',
    answer: 'ホーム画面の「+」ボタンをタップするか、クイック貯金ボタンを使って簡単に記録できます。金額とメモを入力して保存するだけです。',
    category: 'basic',
  },
  {
    id: '3',
    question: '目標はいくつ作れますか？',
    answer: '無料プランでは推し1人につき目標を3つまで作成できます。プレミアムプランでは無制限に目標を作成できます。',
    category: 'basic',
  },
  // 貯金について
  {
    id: '4',
    question: '貯金記録を削除できますか？',
    answer: 'はい、記録画面から各記録をスワイプまたはタップして削除できます。削除した記録は復元できませんのでご注意ください。',
    category: 'savings',
  },
  {
    id: '5',
    question: '貯金記録を編集できますか？',
    answer: 'はい、記録画面から編集したい記録をタップすると、金額やメモを変更できます。',
    category: 'savings',
  },
  {
    id: '6',
    question: '目標金額を達成したらどうなりますか？',
    answer: '目標達成おめでとうございます！🎉 達成時にはお祝いのアニメーションが表示されます。達成後も記録を続けることができます。',
    category: 'savings',
  },
  // プレミアムについて
  {
    id: '7',
    question: 'プレミアムプランの特典は何ですか？',
    answer: 'プレミアムプランでは、広告の非表示、限定テーマ、詳細なレポート機能、クラウドバックアップなどの特典があります。',
    category: 'premium',
  },
  {
    id: '8',
    question: 'プレミアムを解約するには？',
    answer: 'iPhoneの場合は「設定 > Apple ID > サブスクリプション」から、Androidの場合は「Google Play > 定期購入」から解約できます。',
    category: 'premium',
  },
  {
    id: '9',
    question: '購入を復元するには？',
    answer: '設定画面の「プレミアム」セクションから「購入の復元」をタップしてください。同じApple ID/Googleアカウントであれば復元できます。',
    category: 'premium',
  },
  // アカウント・データ
  {
    id: '10',
    question: 'データは安全ですか？',
    answer: 'はい、データは基本的にデバイス内に保存されます。クラウドバックアップを有効にした場合も、データは暗号化されて安全に保存されます。',
    category: 'account',
  },
  {
    id: '11',
    question: '機種変更時にデータを移行できますか？',
    answer: 'プレミアムプランのクラウドバックアップ機能を使うと、新しい端末にデータを復元できます。機種変更前にバックアップを取っておくことをおすすめします。',
    category: 'account',
  },
  {
    id: '12',
    question: 'アカウントを削除するには？',
    answer: 'アカウント削除をご希望の場合は、アプリ内のお問い合わせからご連絡ください。すべてのデータが削除されます。',
    category: 'account',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'すべて', icon: 'apps' as const },
  { id: 'basic', label: '基本', icon: 'help-circle' as const },
  { id: 'savings', label: '貯金', icon: 'wallet' as const },
  { id: 'premium', label: 'プレミアム', icon: 'diamond' as const },
  { id: 'account', label: 'アカウント', icon: 'person' as const },
];

interface AccordionItemProps {
  item: FAQItem;
  isExpanded: boolean;
  onToggle: () => void;
}

function AccordionItem({ item, isExpanded, onToggle }: AccordionItemProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onToggle}
      style={[
        styles.accordionItem,
        { backgroundColor: colors.card },
        isExpanded && { borderColor: colors.primary + '30' },
      ]}
    >
      <View style={styles.questionRow}>
        <Text style={[styles.questionText, { color: colors.text, fontFamily: Fonts.sans }]}>
          {item.question}
        </Text>
        <View style={[styles.expandIcon, { backgroundColor: colors.backgroundSecondary }]}>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={colors.textSecondary}
          />
        </View>
      </View>
      {isExpanded && (
        <View style={styles.answerContainer}>
          <View style={[styles.answerDivider, { backgroundColor: colors.border }]} />
          <Text style={[styles.answerText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
            {item.answer}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export default function FAQScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const handleBack = () => {
    router.back();
  };

  const filteredFAQ = selectedCategory === 'all'
    ? FAQ_DATA
    : FAQ_DATA.filter((item) => item.category === selectedCategory);

  const handleContact = () => {
    Linking.openURL('mailto:shincodeinc@gmail.com?subject=推し貯金アプリへのお問い合わせ');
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
          よくある質問
        </Text>
        <View style={styles.headerSpacer} />
      </LinearGradient>

      {/* Category Filter */}
      <View style={styles.categoryContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((category) => (
            <Pressable
              key={category.id}
              onPress={() => setSelectedCategory(category.id)}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: selectedCategory === category.id
                    ? colors.primary
                    : colors.card,
                },
              ]}
            >
              <Ionicons
                name={category.icon}
                size={14}
                color={selectedCategory === category.id ? '#FFFFFF' : colors.textSecondary}
              />
              <Text
                style={[
                  styles.categoryText,
                  {
                    color: selectedCategory === category.id ? '#FFFFFF' : colors.textSecondary,
                    fontFamily: Fonts.sans,
                  },
                ]}
              >
                {category.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{
          paddingHorizontal: Spacing.md,
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* FAQ List */}
        <Animated.View entering={FadeInDown.duration(400)}>
          <View style={styles.faqList}>
            {filteredFAQ.map((item, index) => (
              <AccordionItem
                key={item.id}
                item={item}
                isExpanded={expandedId === item.id}
                onToggle={() => setExpandedId(expandedId === item.id ? null : item.id)}
              />
            ))}
          </View>
        </Animated.View>

        {/* Contact Section */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <View style={[styles.contactCard, { backgroundColor: colors.card }]}>
            <View style={[styles.contactIcon, { backgroundColor: colors.primary + '15' }]}>
              <Ionicons name="chatbubbles" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.contactTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              お探しの回答が見つかりませんか？
            </Text>
            <Text style={[styles.contactText, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              お気軽にお問い合わせください。通常1〜2営業日以内にご返信いたします。
            </Text>
            <Pressable
              onPress={handleContact}
              style={({ pressed }) => [
                styles.contactButton,
                { backgroundColor: colors.primary },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Ionicons name="mail" size={18} color="#FFFFFF" />
              <Text style={[styles.contactButtonText, { fontFamily: Fonts.sans }]}>
                お問い合わせ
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
  // Category Filter
  categoryContainer: {
    paddingBottom: Spacing.md,
  },
  categoryScroll: {
    paddingHorizontal: Spacing.md,
    gap: 8,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  // FAQ List
  faqList: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  accordionItem: {
    borderRadius: 16,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  questionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 22,
  },
  expandIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerContainer: {
    marginTop: Spacing.md,
  },
  answerDivider: {
    height: 1,
    marginBottom: Spacing.md,
  },
  answerText: {
    fontSize: 14,
    lineHeight: 22,
  },
  // Contact Card
  contactCard: {
    alignItems: 'center',
    padding: Spacing.xl,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
  contactIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  contactTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  contactText: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 999,
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
