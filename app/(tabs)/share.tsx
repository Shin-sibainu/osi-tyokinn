import { useCallback, useState, useRef, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';

import { useRouter } from 'expo-router';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useSavingsStats } from '@/hooks/use-savings';
import { useSelectedOshiContext } from '@/contexts/selected-oshi-context';
import { useActiveGoals } from '@/hooks/use-goals';
import { useIsPro } from '@/hooks/use-subscription';
import { Spacing, Fonts, ChartColors } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = Math.min(SCREEN_WIDTH * 0.75, 280);
const CARD_HEIGHT = CARD_WIDTH * (16 / 9);

// カードテンプレートの定義
const CARD_TEMPLATES = [
  // === 無料テンプレート (3つ) ===
  {
    id: 'sakura',
    name: '桜ピンク',
    colors: ['#FF6B9D', '#FF8AAE', '#FFADC6'] as const,
  },
  {
    id: 'midnight',
    name: 'ミッドナイト',
    colors: ['#1A1A2E', '#16213E', '#0F3460'] as const,
  },
  {
    id: 'forest',
    name: 'フォレスト',
    colors: ['#134E5E', '#2E8B57', '#71B280'] as const,
  },
  // === プレミアムテンプレート ===
  {
    id: 'aurora',
    name: 'オーロラ',
    colors: ['#667eea', '#764ba2', '#f093fb'] as const,
  },
  {
    id: 'sunset',
    name: 'サンセット',
    colors: ['#FA709A', '#FEE140', '#FA709A'] as const,
  },
  {
    id: 'ocean',
    name: 'オーシャン',
    colors: ['#2193b0', '#6dd5ed', '#89f7fe'] as const,
  },
  {
    id: 'neon',
    name: 'ネオン',
    colors: ['#fc00ff', '#00dbde', '#fc466b'] as const,
  },
  {
    id: 'gold',
    name: 'ゴールド',
    colors: ['#BF953F', '#FCF6BA', '#B38728'] as const,
  },
  {
    id: 'lavender',
    name: 'ラベンダー',
    colors: ['#E8CBC0', '#636FA4', '#9796f0'] as const,
  },
  {
    id: 'fire',
    name: 'ファイヤー',
    colors: ['#f12711', '#f5af19', '#f12711'] as const,
  },
  {
    id: 'mint',
    name: 'ミント',
    colors: ['#11998e', '#38ef7d', '#a8e6cf'] as const,
  },
  {
    id: 'galaxy',
    name: 'ギャラクシー',
    colors: ['#0f0c29', '#302b63', '#24243e'] as const,
  },
];

// 無料ユーザーが使えるテンプレート数
const FREE_TEMPLATE_LIMIT = 3;

export default function ShareScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const cardRef = useRef<View>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(0);
  const [saving, setSaving] = useState(false);

  const { isPro } = useIsPro();
  const { stats, refetch: refetchStats } = useSavingsStats();
  const { selectedOshi, oshis, refetchOshis, selectedGoalId } = useSelectedOshiContext();
  const { goals, refetch: refetchGoals } = useActiveGoals(selectedOshi?.id);

  const [isReady, setIsReady] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchStats(), refetchOshis(), refetchGoals()]);
    setRefreshing(false);
  }, [refetchStats, refetchOshis, refetchGoals]);

  // 画面がフォーカスされたときにデータを再取得
  useFocusEffect(
    useCallback(() => {
      // 少し遅延させてからレンダリングを開始（ページ遷移アニメーション対策）
      const timer = setTimeout(() => {
        setIsReady(true);
      }, 100);

      refetchStats();
      refetchOshis();
      refetchGoals();

      return () => {
        clearTimeout(timer);
      };
    }, [refetchStats, refetchOshis, refetchGoals])
  );

  // 選択中の推しまたは目標が変わったときに目標を再取得
  useEffect(() => {
    refetchGoals();
  }, [selectedOshi?.id, selectedGoalId]);

  // メインの推し（選択中の推し）
  const mainOshi = selectedOshi;

  // 選択中の推しを追加してからの日数計算
  const startDate = selectedOshi ? new Date(selectedOshi.created_at) : new Date();
  const today = new Date();
  const daysSinceStart = Math.floor(
    (today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  // メインの目標（選択中の目標、なければ最初の目標）
  const mainGoal = goals.length > 0
    ? (selectedGoalId ? goals.find(g => g.id === selectedGoalId) : null) || goals[0]
    : null;
  const goalProgress = mainGoal
    ? Math.round((mainGoal.current_amount / mainGoal.target_amount) * 100)
    : 0;

  const formatAmount = (amount: number) => {
    return `¥${amount.toLocaleString('ja-JP')}`;
  };

  const currentTemplate = CARD_TEMPLATES[selectedTemplate];

  // カードの3Dアニメーション
  const cardScale = useSharedValue(1);
  const cardRotateX = useSharedValue(0);
  const cardRotateY = useSharedValue(0);
  const isPressed = useSharedValue(false);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { scale: cardScale.value },
      { rotateX: `${cardRotateX.value}deg` },
      { rotateY: `${cardRotateY.value}deg` },
    ],
  }));

  // 長押しジェスチャー - タッチ位置に応じて傾く
  const longPressGesture = Gesture.LongPress()
    .minDuration(150)
    .onStart((e) => {
      isPressed.value = true;
      cardScale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
      
      // タッチ位置からカードの中心からのオフセットを計算
      const centerX = CARD_WIDTH / 2;
      const centerY = CARD_HEIGHT / 2;
      const offsetX = (e.x - centerX) / centerX; // -1 to 1
      const offsetY = (e.y - centerY) / centerY; // -1 to 1
      
      // 傾きを計算（タッチ位置の反対方向に傾く）
      cardRotateY.value = withSpring(offsetX * 12, { damping: 12, stiffness: 200 });
      cardRotateX.value = withSpring(-offsetY * 12, { damping: 12, stiffness: 200 });
    })
    .onEnd(() => {
      isPressed.value = false;
      cardScale.value = withSpring(1, { damping: 15, stiffness: 300 });
      cardRotateX.value = withSpring(0, { damping: 15, stiffness: 200 });
      cardRotateY.value = withSpring(0, { damping: 15, stiffness: 200 });
    });

  // パンジェスチャー - ドラッグ中に傾きを追従
  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (isPressed.value) {
        const centerX = CARD_WIDTH / 2;
        const centerY = CARD_HEIGHT / 2;
        const offsetX = (e.x - centerX) / centerX;
        const offsetY = (e.y - centerY) / centerY;
        
        // より滑らかな傾き
        cardRotateY.value = withSpring(offsetX * 15, { damping: 20, stiffness: 300 });
        cardRotateX.value = withSpring(-offsetY * 15, { damping: 20, stiffness: 300 });
      }
    })
    .onEnd(() => {
      if (isPressed.value) {
        isPressed.value = false;
        cardScale.value = withSpring(1, { damping: 15, stiffness: 300 });
        cardRotateX.value = withSpring(0, { damping: 15, stiffness: 200 });
        cardRotateY.value = withSpring(0, { damping: 15, stiffness: 200 });
      }
    });

  // タップジェスチャー
  const tapGesture = Gesture.Tap()
    .onStart(() => {
      cardScale.value = withSpring(0.95, { damping: 15, stiffness: 400 });
    })
    .onEnd(() => {
      cardScale.value = withSpring(1.02, { damping: 10, stiffness: 400 });
      setTimeout(() => {
        cardScale.value = withSpring(1, { damping: 15, stiffness: 300 });
      }, 100);
    });

  // ジェスチャーを同時に認識
  const composedGesture = Gesture.Simultaneous(
    longPressGesture,
    panGesture,
    tapGesture
  );

  // 画像を保存
  const handleSaveImage = async () => {
    if (!cardRef.current) return;

    try {
      setSaving(true);

      // 権限を確認
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('エラー', '写真ライブラリへのアクセス権限が必要です');
        return;
      }

      // カードをキャプチャ
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
      });

      // 保存
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert('完了', '画像を保存しました！');
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('エラー', '画像の保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  // シェア
  const handleShare = async () => {
    if (!cardRef.current) return;

    try {
      setSaving(true);

      // カードをキャプチャ
      const uri = await captureRef(cardRef, {
        format: 'png',
        quality: 1,
      });

      // シェア可能か確認
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('エラー', 'シェア機能が利用できません');
        return;
      }

      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: '進捗をシェア',
      });
    } catch (error) {
      console.error('Share error:', error);
      Alert.alert('エラー', 'シェアに失敗しました');
    } finally {
      setSaving(false);
    }
  };

  return (
    <GestureHandlerRootView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ヘッダー */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.sm,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerSpacer} />
        <Text
          style={[
            styles.headerTitle,
            { color: colors.text, fontFamily: Fonts.sans },
          ]}
        >
          進捗をシェア
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{
          paddingBottom: insets.bottom + 120,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* シェアカードプレビュー */}
        <Animated.View
          entering={isReady ? FadeIn.duration(300) : undefined}
          style={styles.cardPreviewContainer}
        >
          <GestureDetector gesture={composedGesture}>
            <Animated.View
              ref={cardRef}
              collapsable={false}
              style={[styles.shareCard, cardAnimatedStyle]}
            >
              <LinearGradient
                colors={[...currentTemplate.colors]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.shareCardGradient}
              >
                {/* ✨ キラキラ装飾 */}
                <View style={styles.sparkleContainer}>
                  <Text style={[styles.sparkle, styles.sparkle1]}>✦</Text>
                  <Text style={[styles.sparkle, styles.sparkle2]}>✧</Text>
                  <Text style={[styles.sparkle, styles.sparkle3]}>✦</Text>
                  <Text style={[styles.sparkle, styles.sparkle4]}>✧</Text>
                  <Text style={[styles.sparkle, styles.sparkle5]}>⋆</Text>
                </View>

                {/* 背景装飾 - ソフトな円 */}
                <View style={styles.bgCircle1} />
                <View style={styles.bgCircle2} />
                <View style={styles.bgCircle3} />

                {/* トップ: 推し情報 */}
                <View style={styles.topSection}>
                  <View style={styles.avatarWrapper}>
                    <View style={styles.avatarGlow} />
                    <View style={styles.avatarContainer}>
                      {mainOshi?.image_url ? (
                        <Image
                          source={{ uri: mainOshi.image_url }}
                          style={styles.avatarImage}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={styles.avatarPlaceholder}>
                          <Text style={styles.avatarInitial}>
                            {mainOshi?.name?.charAt(0) || '♡'}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Text style={styles.oshiName} numberOfLines={1}>
                    {mainOshi?.name || '推しを設定してね'}
                  </Text>
                  <View style={styles.daysBadge}>
                    <Ionicons name="heart" size={12} color="#FFFFFF" />
                    <Text style={styles.daysBadgeText}>
                      {daysSinceStart}日目
                    </Text>
                  </View>
                </View>

                {/* メイン: 貯金額を大きく表示 */}
                <View style={styles.mainSection}>
                  <Text style={styles.savingsLabel}>
                    {mainGoal ? '貯金額' : 'TOTAL SAVED'}
                  </Text>
                  <Text style={styles.savingsAmount}>
                    ¥{(mainGoal ? mainGoal.current_amount : stats.totalSaved).toLocaleString()}
                  </Text>
                  
                  {/* 目標進捗バー */}
                  {mainGoal && (
                    <View style={styles.progressSection}>
                      <View style={styles.progressInfo}>
                        <Text style={styles.goalTitle} numberOfLines={1}>
                          🎯 {mainGoal.title}
                        </Text>
                        <Text style={styles.progressPercent}>{goalProgress}%</Text>
                      </View>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${Math.min(goalProgress, 100)}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles.goalTargetText}>
                        目標 ¥{mainGoal.target_amount.toLocaleString()}
                      </Text>
                    </View>
                  )}
                </View>

                {/* フッター: アプリ名 */}
                <View style={styles.cardFooter}>
                  <View style={styles.footerLine} />
                  <Text style={styles.appName}>推し貯金</Text>
                </View>
              </LinearGradient>
            </Animated.View>
          </GestureDetector>

          <View style={styles.previewHint}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={colors.textSecondary}
            />
            <Text
              style={[
                styles.previewHintText,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              プレビューはInstagramストーリー用に最適化されています
            </Text>
          </View>
        </Animated.View>

        {/* テンプレート選択 */}
        <Animated.View
          entering={isReady ? FadeIn.delay(50).duration(300) : undefined}
          style={styles.templateSection}
        >
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
          >
            カードテンプレート
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templateList}
          >
            {CARD_TEMPLATES.map((template, index) => {
              const isLocked = !isPro && index >= FREE_TEMPLATE_LIMIT;
              const isSelected = selectedTemplate === index;
              
              return (
                <Pressable
                  key={template.id}
                  onPress={() => {
                    if (isLocked) {
                      // プレミアムテンプレートをタップした場合、ペイウォールへ
                      router.push('/paywall');
                    } else {
                      setSelectedTemplate(index);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.templateItem,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  <LinearGradient
                    colors={[...template.colors]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.templateGradient,
                      isSelected && [
                        styles.templateSelected,
                        { borderColor: colors.primary },
                      ],
                      isLocked && styles.templateLocked,
                    ]}
                  >
                    {isLocked && (
                      <View style={styles.lockOverlay}>
                        <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
                      </View>
                    )}
                  </LinearGradient>
                  <Text
                    style={[
                      styles.templateName,
                      { 
                        color: isSelected ? colors.primary : colors.textSecondary,
                        fontFamily: Fonts.sans,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {template.name}
                  </Text>
                  {isLocked && (
                    <View style={[styles.premiumBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.premiumBadgeText}>PRO</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* アクションボタン */}
        <Animated.View
          entering={isReady ? FadeIn.delay(100).duration(300) : undefined}
          style={styles.actionsSection}
        >
          <Pressable
            onPress={handleSaveImage}
            disabled={saving}
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: colors.primary },
              pressed && { transform: [{ scale: 0.98 }] },
              saving && { opacity: 0.6 },
            ]}
          >
            <Ionicons name="download" size={20} color="#FFFFFF" />
            <Text
              style={[styles.primaryButtonText, { fontFamily: Fonts.sans }]}
            >
              {saving ? '処理中...' : '画像を生成して保存'}
            </Text>
          </Pressable>

          <View style={styles.quickShareSection}>
            <Text
              style={[
                styles.quickShareLabel,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              クイックシェア
            </Text>
            <View style={styles.shareButtons}>
              <Pressable
                onPress={handleShare}
                disabled={saving}
                style={({ pressed }) => [
                  styles.shareButton,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name="logo-twitter" size={24} color="#1da1f2" />
              </Pressable>
              <Pressable
                onPress={handleShare}
                disabled={saving}
                style={({ pressed }) => [
                  styles.shareButton,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name="logo-instagram" size={24} color="#E4405F" />
              </Pressable>
              <Pressable
                onPress={handleShare}
                disabled={saving}
                style={({ pressed }) => [
                  styles.shareButton,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name="chatbubble" size={24} color="#06C755" />
              </Pressable>
              <Pressable
                onPress={handleShare}
                disabled={saving}
                style={({ pressed }) => [
                  styles.shareButton,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons
                  name="ellipsis-horizontal"
                  size={24}
                  color={colors.textSecondary}
                />
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </GestureHandlerRootView>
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
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  headerSpacer: {
    width: 40,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  // Card Preview
  cardPreviewContainer: {
    alignItems: 'center',
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.md,
  },
  shareCard: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 40,
    overflow: 'hidden',
    shadowColor: '#FF6B9D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 10,
  },
  shareCardGradient: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
    borderRadius: 40,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  // ✨ キラキラ装飾
  sparkleContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  sparkle: {
    position: 'absolute',
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
  },
  sparkle1: { top: '10%', left: '10%', fontSize: 20 },
  sparkle2: { top: '15%', right: '15%', fontSize: 14 },
  sparkle3: { top: '45%', left: '5%', fontSize: 12 },
  sparkle4: { bottom: '25%', right: '8%', fontSize: 18 },
  sparkle5: { bottom: '35%', left: '15%', fontSize: 10 },
  // 背景の円
  bgCircle1: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  bgCircle2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  bgCircle3: {
    position: 'absolute',
    top: '40%',
    right: -30,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  // トップセクション
  topSection: {
    alignItems: 'center',
    gap: 8,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 4,
  },
  avatarGlow: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.5)',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  avatarInitial: {
    fontSize: 32,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  oshiName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  daysBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  daysBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // メインセクション
  mainSection: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  savingsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 3,
    marginBottom: 4,
  },
  savingsAmount: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
    textShadowColor: 'rgba(0,0,0,0.2)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  progressSection: {
    width: '100%',
    marginTop: 20,
    backgroundColor: 'rgba(0,0,0,0.15)',
    borderRadius: 16,
    padding: 14,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  goalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  progressPercent: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
  },
  goalTargetText: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'right',
    marginTop: 8,
  },
  // フッター
  cardFooter: {
    alignItems: 'center',
    gap: 8,
  },
  footerLine: {
    width: 40,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 1,
  },
  appName: {
    fontSize: 11,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  // Preview Hint
  previewHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
  },
  previewHintText: {
    fontSize: 12,
  },
  // Template Section
  templateSection: {
    marginTop: 40,
    paddingHorizontal: Spacing.md,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  templateList: {
    gap: 16,
    paddingBottom: 16,
  },
  templateItem: {
    width: 72,
    alignItems: 'center',
    position: 'relative',
  },
  templateGradient: {
    width: 72,
    height: 72,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  templateSelected: {
    borderWidth: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  templateLocked: {
    opacity: 0.5,
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateName: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },
  premiumBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  premiumBadgeText: {
    fontSize: 8,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  // Actions Section
  actionsSection: {
    marginTop: 32,
    paddingHorizontal: Spacing.md,
    gap: 16,
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    shadowColor: '#FF6B9D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  quickShareSection: {
    gap: 12,
  },
  quickShareLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 2,
    paddingHorizontal: 4,
  },
  shareButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  shareButton: {
    flex: 1,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});
