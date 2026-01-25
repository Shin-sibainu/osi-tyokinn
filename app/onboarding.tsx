import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Spacing } from '@/constants/theme';
import { useOnboarding } from '@/hooks/use-onboarding';
import { useOshiMutations } from '@/hooks/use-oshi';
import { useThemeColors } from '@/hooks/use-theme-colors';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const PRESET_COLORS = [
  '#FF6B9D', '#FF8A65', '#FFD54F', '#81C784', '#4FC3F7',
  '#7986CB', '#BA68C8', '#F06292', '#90A4AE', '#A1887F',
];

type StepType = 'info' | 'oshi-register' | 'share';

interface OnboardingStep {
  id: string;
  type: StepType;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  highlight: string;
  subtitle: string;
  description: string;
  badges?: { icon: keyof typeof Ionicons.glyphMap; color: string; rotate: number; position: 'top-right' | 'bottom-left' }[];
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    type: 'info',
    icon: 'heart',
    iconColor: Colors.dark.primary,
    title: '推し',
    highlight: '貯金',
    subtitle: 'Oshi Savings',
    description: '推しのために貯金を始めよう！\n目標を設定して、推し活をもっと楽しく。',
  },
  {
    id: 'oshi-info',
    type: 'info',
    icon: 'star',
    iconColor: '#FBBF24',
    title: '推しを',
    highlight: '登録',
    subtitle: 'Register Your Oshi',
    description: 'あなたの推しを登録しましょう。\n複数の推しも登録できます！',
  },
  {
    id: 'oshi-register',
    type: 'oshi-register',
    icon: 'person-add',
    iconColor: '#FBBF24',
    title: '推しを',
    highlight: '登録しよう',
    subtitle: 'Create Your First Oshi',
    description: '',
  },
  {
    id: 'share',
    type: 'share',
    icon: 'share-social',
    iconColor: Colors.dark.primary,
    title: 'SNSで進捗を',
    highlight: 'シェアして楽しもう',
    subtitle: 'Share Your Progress',
    description: '貯金の達成状況をSNSでシェア！\n他のファンと一緒に推しへの想いを\nカタチにしてモチベーションUP。',
    badges: [
      { icon: 'checkmark-circle', color: '#34D399', rotate: 12, position: 'top-right' },
      { icon: 'camera', color: '#A78BFA', rotate: -6, position: 'bottom-left' },
    ],
  },
];

// ============================================
// スプラッシュスクリーン
// ============================================
function SplashScreen({ onComplete }: { onComplete: () => void }) {
  const colors = useThemeColors();
  
  const bounceScale = useSharedValue(0.5);
  const bounceOpacity = useSharedValue(0);
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0.5);
  const dot1 = useSharedValue(0);
  const dot2 = useSharedValue(0);
  const dot3 = useSharedValue(0);

  useEffect(() => {
    bounceScale.value = withSpring(1, { damping: 12, stiffness: 100 });
    bounceOpacity.value = withTiming(1, { duration: 400 });

    pulseScale.value = withRepeat(
      withTiming(1.4, { duration: 1500, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );
    pulseOpacity.value = withRepeat(
      withTiming(0, { duration: 1500, easing: Easing.out(Easing.ease) }),
      -1,
      false
    );

    dot1.value = withRepeat(withTiming(1, { duration: 600 }), -1, true);
    dot2.value = withDelay(150, withRepeat(withTiming(1, { duration: 600 }), -1, true));
    dot3.value = withDelay(300, withRepeat(withTiming(1, { duration: 600 }), -1, true));

    const timer = setTimeout(() => onComplete(), 3000);
    return () => clearTimeout(timer);
  }, []);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounceScale.value }],
    opacity: bounceOpacity.value,
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
    opacity: pulseOpacity.value,
  }));

  const dot1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(dot1.value, [0, 1], [0, -8]) }],
  }));
  const dot2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(dot2.value, [0, 1], [0, -8]) }],
  }));
  const dot3Style = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(dot3.value, [0, 1], [0, -8]) }],
  }));

  return (
    <View style={[styles.splashContainer, { backgroundColor: colors.background }]}>
      <View style={styles.bgCircles}>
        <View style={[styles.bgCircle1, { backgroundColor: colors.primary }]} />
        <View style={[styles.bgCircle2, { backgroundColor: '#A78BFA' }]} />
        <View style={[styles.bgCircle3, { backgroundColor: '#60A5FA' }]} />
      </View>

      <View style={styles.splashContent}>
        <Animated.View style={[styles.iconWrapper, iconStyle]}>
          <Animated.View style={[styles.iconPulse, { backgroundColor: colors.primary }, pulseStyle]} />
          <Image
            source={require('../推し貯金.png')}
            style={styles.splashAppIcon}
            contentFit="contain"
          />
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400).duration(600)} style={styles.splashTitleContainer}>
          <Text style={[styles.splashTitle, { color: colors.text }]}>
            <Text style={{ color: colors.primary }}>推し</Text>貯金
          </Text>
          <Text style={[styles.splashSubtitle, { color: colors.textSecondary }]}>
            Oshi Savings
          </Text>
        </Animated.View>
      </View>

      <View style={styles.dotsContainer}>
        <View style={styles.dots}>
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, dot1Style]} />
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, dot2Style]} />
          <Animated.View style={[styles.dot, { backgroundColor: colors.primary }, dot3Style]} />
        </View>
      </View>
    </View>
  );
}

// ============================================
// 情報ページ
// ============================================
function InfoPage({ step, isActive }: { step: OnboardingStep; isActive: boolean }) {
  const colors = useThemeColors();
  const iconScale = useSharedValue(0.5);

  useEffect(() => {
    if (isActive) {
      iconScale.value = withSpring(1, { damping: 12, stiffness: 120 });
    } else {
      iconScale.value = 0.5;
    }
  }, [isActive]);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  return (
    <View style={[styles.pageContainer, { width: SCREEN_WIDTH }]}>
      <View style={styles.pageBackground}>
        <View style={[styles.pageBgCircle, { backgroundColor: step.iconColor + '15' }]} />
      </View>

      <Animated.View style={[styles.pageIconContainer, iconAnimStyle]}>
        <View style={[styles.pageIconGlow, { backgroundColor: step.iconColor + '30' }]} />
        <View style={[styles.pageIconBox, { backgroundColor: colors.card }]}>
          <Ionicons name={step.icon} size={56} color={step.iconColor} />
          {step.badges?.map((badge, i) => (
            <View
              key={i}
              style={[
                styles.iconBadge,
                badge.position === 'top-right' ? styles.badgeTopRight : styles.badgeBottomLeft,
                { backgroundColor: badge.color, transform: [{ rotate: `${badge.rotate}deg` }] },
              ]}
            >
              <Ionicons name={badge.icon} size={20} color="#FFFFFF" />
            </View>
          ))}
        </View>
      </Animated.View>

      <View style={styles.pageTextContainer}>
        <Text style={[styles.pageTitle, { color: colors.text }]}>
          {step.title}
          {'\n'}
          <Text style={{ color: step.iconColor }}>{step.highlight}</Text>
        </Text>
        <Text style={[styles.pageSubtitle, { color: colors.textSecondary }]}>
          {step.subtitle}
        </Text>
        <Text style={[styles.pageDescription, { color: colors.textTertiary }]}>
          {step.description}
        </Text>
      </View>

      {/* デコレーション */}
      <View style={styles.decorations}>
        <Animated.View style={[styles.decoration1, { opacity: 0.2 }]}>
          <Ionicons name="heart" size={24} color={colors.primary} />
        </Animated.View>
        <Animated.View style={[styles.decoration2, { opacity: 0.2 }]}>
          <Ionicons name="star" size={20} color="#FBBF24" />
        </Animated.View>
      </View>
    </View>
  );
}

// ============================================
// 推し登録ページ
// ============================================
function OshiRegisterPage({ isActive, onOshiCreated }: { isActive: boolean; onOshiCreated: () => void }) {
  const colors = useThemeColors();
  const { createOshi, loading } = useOshiMutations();
  
  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const openSettings = () => {
    if (Platform.OS === 'ios') {
      Linking.openURL('app-settings:');
    } else {
      Linking.openSettings();
    }
  };

  const pickImage = async () => {
    const { status: existingStatus } = await ImagePicker.getMediaLibraryPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      Alert.alert(
        '写真ライブラリへのアクセス',
        '推しの画像を設定するには、設定アプリから写真へのアクセスを許可してください。',
        [
          { text: 'キャンセル', style: 'cancel' },
          { text: '設定を開く', onPress: openSettings },
        ]
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleCreate = async () => {
    if (!name.trim()) {
      Alert.alert('エラー', '推しの名前を入力してください');
      return;
    }

    setUploading(true);

    // createOshiが内部で画像をローカルに保存する
    const result = await createOshi({
      name: name.trim(),
      color: selectedColor,
      category: null,
      image_url: imageUri, // 選択した画像URIをそのまま渡す（hookがローカル保存する）
    });

    setUploading(false);

    if (result) {
      onOshiCreated();
    } else {
      Alert.alert('エラー', '推しの登録に失敗しました');
    }
  };

  const isLoading = loading || uploading;

  return (
    <View style={[styles.pageContainer, { width: SCREEN_WIDTH }]}>
      <View style={styles.pageBackground}>
        <View style={[styles.pageBgCircle, { backgroundColor: '#FBBF24' + '15' }]} />
      </View>

      <ScrollView 
        style={styles.registerScrollView}
        contentContainerStyle={styles.registerContentCentered}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 画像選択 */}
        <Pressable onPress={pickImage} disabled={isLoading} style={styles.imagePickerLarge}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={[styles.oshiImagePreview, { borderColor: selectedColor }]} contentFit="cover" />
          ) : (
            <View style={[styles.oshiImagePlaceholder, { backgroundColor: selectedColor + '20', borderColor: selectedColor }]}>
              {name ? (
                <Text style={[styles.oshiInitialLarge, { color: selectedColor }]}>{name.charAt(0)}</Text>
              ) : (
                <Ionicons name="camera" size={40} color={selectedColor} />
              )}
            </View>
          )}
          <View style={[styles.cameraOverlay, { backgroundColor: selectedColor }]}>
            <Ionicons name="camera" size={16} color="#FFFFFF" />
          </View>
        </Pressable>

        {/* 名前入力 */}
        <View style={styles.inputContainer}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>推しの名前</Text>
          <TextInput
            style={[styles.textInput, { backgroundColor: colors.card, color: colors.text, borderColor: colors.border }]}
            placeholder="例：山田太郎"
            placeholderTextColor={colors.textTertiary}
            value={name}
            onChangeText={setName}
            editable={!isLoading}
          />
        </View>

        {/* カラー選択 */}
        <View style={styles.colorSection}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>推しカラー</Text>
          <View style={styles.colorGrid}>
            {PRESET_COLORS.map((color) => (
              <Pressable
                key={color}
                onPress={() => !isLoading && setSelectedColor(color)}
                style={[
                  styles.colorItem,
                  { backgroundColor: color },
                  selectedColor === color && styles.colorItemSelected,
                ]}
              >
                {selectedColor === color && <Ionicons name="checkmark" size={20} color="#FFFFFF" />}
              </Pressable>
            ))}
          </View>
        </View>

        {/* 登録ボタン */}
        <Pressable
          onPress={handleCreate}
          disabled={isLoading || !name.trim()}
          style={({ pressed }) => [
            styles.registerButton,
            { backgroundColor: selectedColor, opacity: (!name.trim() || isLoading) ? 0.5 : (pressed ? 0.9 : 1) },
          ]}
        >
          {isLoading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.registerButtonText}>
                {uploading ? 'アップロード中...' : '登録中...'}
              </Text>
            </View>
          ) : (
            <Text style={styles.registerButtonText}>推しを登録</Text>
          )}
        </Pressable>

        <Text style={[styles.skipHint, { color: colors.textTertiary }]}>
          後から設定画面で追加・編集できます
        </Text>
      </ScrollView>
    </View>
  );
}

// ============================================
// メインコンポーネント
// ============================================
export default function OnboardingScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useOnboarding();
  
  const [showSplash, setShowSplash] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [oshiCreated, setOshiCreated] = useState(false);

  const currentStep = ONBOARDING_STEPS[currentIndex];
  const isLastStep = currentIndex === ONBOARDING_STEPS.length - 1;
  const isOshiRegisterStep = currentStep.type === 'oshi-register';

  const handleNext = () => {
    if (isLastStep) {
      handleComplete();
    } else if (isOshiRegisterStep && !oshiCreated) {
      Alert.alert(
        '推しを登録しますか？',
        '後から設定画面で登録することもできます。',
        [
          { text: '登録する', style: 'cancel' },
          { text: 'スキップ', onPress: () => setCurrentIndex(currentIndex + 1) },
        ]
      );
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = async () => {
    await completeOnboarding();
    router.replace('/(tabs)');
  };

  const handleOshiCreated = () => {
    setOshiCreated(true);
    setTimeout(() => setCurrentIndex(currentIndex + 1), 500);
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  const renderContent = () => {
    if (currentStep.type === 'oshi-register') {
      return <OshiRegisterPage isActive={true} onOshiCreated={handleOshiCreated} />;
    } else {
      return <InfoPage step={currentStep} isActive={true} />;
    }
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* スキップボタン */}
      <Animated.View
        entering={FadeIn.delay(300)}
        style={[styles.skipButton, { top: insets.top + Spacing.md }]}
      >
        <Pressable
          onPress={handleSkip}
          style={({ pressed }) => [styles.skipPressable, pressed && { opacity: 0.7 }]}
        >
          <Text style={[styles.skipText, { color: colors.textSecondary }]}>スキップ</Text>
        </Pressable>
      </Animated.View>

      {/* コンテンツ */}
      <View style={styles.contentContainer}>
        {renderContent()}
      </View>

      {/* 下部コントロール */}
      <Animated.View
        entering={FadeInUp.delay(400).duration(500)}
        style={[styles.controls, { paddingBottom: insets.bottom + Spacing.lg }]}
      >
        {/* ページインジケーター */}
        <View style={styles.indicators}>
          {ONBOARDING_STEPS.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                {
                  backgroundColor: index === currentIndex ? colors.primary : colors.textTertiary + '40',
                  width: index === currentIndex ? 24 : 8,
                },
              ]}
            />
          ))}
        </View>

        {/* ボタン */}
        {!isOshiRegisterStep && (
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextButton,
              pressed && { transform: [{ scale: 0.96 }], opacity: 0.9 },
            ]}
          >
            <LinearGradient
              colors={[colors.primary, '#FF7BA8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.nextButtonGradient}
            >
              <Text style={styles.nextButtonText}>
                {isLastStep ? '推し貯金を始める' : '次へ'}
              </Text>
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
            </LinearGradient>
          </Pressable>
        )}

        {isOshiRegisterStep && (
          <Pressable onPress={() => setCurrentIndex(currentIndex + 1)}>
            <Text style={[styles.skipLinkText, { color: colors.textSecondary }]}>
              スキップして後で登録する
            </Text>
          </Pressable>
        )}

        {isLastStep && (
          <Text style={[styles.termsText, { color: colors.textTertiary }]}>
            利用規約とプライバシーポリシーに同意の上、開始してください
          </Text>
        )}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  contentContainer: { flex: 1 },
  
  // Splash
  splashContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bgCircles: { ...StyleSheet.absoluteFillObject, opacity: 0.1 },
  bgCircle1: { position: 'absolute', top: -80, left: -80, width: 320, height: 320, borderRadius: 160, opacity: 0.3 },
  bgCircle2: { position: 'absolute', top: '50%', right: -80, width: 240, height: 240, borderRadius: 120, opacity: 0.2 },
  bgCircle3: { position: 'absolute', bottom: -80, left: '33%', width: 320, height: 320, borderRadius: 160, opacity: 0.2 },
  splashContent: { alignItems: 'center' },
  iconWrapper: { position: 'relative', marginBottom: Spacing.lg },
  iconPulse: { position: 'absolute', top: -16, left: -16, right: -16, bottom: -16, borderRadius: 32 },
  iconCard: { padding: 24, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.3, shadowRadius: 16, elevation: 8 },
  splashAppIcon: { width: 140, height: 140, borderRadius: 28 },
  starBadge: { position: 'absolute', top: -8, right: -8, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#1E1E1E' },
  splashTitleContainer: { alignItems: 'center' },
  splashTitle: { fontSize: 40, fontWeight: '900', letterSpacing: -0.5, marginBottom: 8 },
  splashSubtitle: { fontSize: 14, fontWeight: '500', letterSpacing: 4, textTransform: 'uppercase', opacity: 0.8 },
  dotsContainer: { position: 'absolute', bottom: 48, alignItems: 'center', opacity: 0.6 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },

  // Page
  pageContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl },
  pageBackground: { ...StyleSheet.absoluteFillObject, overflow: 'hidden' },
  pageBgCircle: { position: 'absolute', top: '20%', left: '50%', marginLeft: -150, width: 300, height: 300, borderRadius: 150 },
  pageIconContainer: { position: 'relative', marginBottom: Spacing.xxl },
  pageIconGlow: { position: 'absolute', top: -20, left: -20, right: -20, bottom: -20, borderRadius: 36, opacity: 0.5 },
  pageIconBox: { padding: 28, borderRadius: 28, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 12, elevation: 6 },
  iconBadge: { position: 'absolute', width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#1E1E1E' },
  badgeTopRight: { top: -16, right: -16 },
  badgeBottomLeft: { bottom: -16, left: -16 },
  pageTextContainer: { alignItems: 'center', paddingHorizontal: Spacing.lg },
  pageTitle: { fontSize: 32, fontWeight: '900', letterSpacing: -0.5, marginBottom: 8, textAlign: 'center', lineHeight: 42 },
  pageSubtitle: { fontSize: 12, fontWeight: '500', letterSpacing: 3, textTransform: 'uppercase', marginBottom: Spacing.lg },
  pageDescription: { fontSize: 16, lineHeight: 26, textAlign: 'center', fontWeight: '400' },
  decorations: { ...StyleSheet.absoluteFillObject, pointerEvents: 'none' },
  decoration1: { position: 'absolute', top: '25%', left: 40 },
  decoration2: { position: 'absolute', bottom: '35%', right: 40 },

  // Oshi Register
  registerScrollView: { flex: 1, width: SCREEN_WIDTH },
  registerContentCentered: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xl },
  imagePickerLarge: { position: 'relative', marginBottom: Spacing.lg },
  oshiImagePreview: { width: 120, height: 120, borderRadius: 60, borderWidth: 3 },
  oshiImagePlaceholder: { width: 120, height: 120, borderRadius: 60, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  oshiInitialLarge: { fontSize: 48, fontWeight: '700' },
  cameraOverlay: { position: 'absolute', bottom: 0, right: 0, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#1E1E1E' },
  inputContainer: { width: '100%', marginBottom: Spacing.lg },
  inputLabel: { fontSize: 14, fontWeight: '500', marginBottom: 8 },
  textInput: { width: '100%', height: 52, borderRadius: 16, paddingHorizontal: 16, fontSize: 16, borderWidth: 1 },
  colorSection: { width: '100%', marginBottom: Spacing.lg },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  colorItem: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  colorItemSelected: { borderWidth: 3, borderColor: '#FFFFFF', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
  registerButton: { width: '100%', height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: Spacing.md },
  registerButtonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  skipHint: { fontSize: 12, marginTop: Spacing.md, textAlign: 'center' },

  // Controls
  skipButton: { position: 'absolute', right: Spacing.lg, zIndex: 10 },
  skipPressable: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md },
  skipText: { fontSize: 14, fontWeight: '500' },
  controls: { paddingHorizontal: Spacing.xl, gap: Spacing.lg },
  indicators: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  indicator: { height: 8, borderRadius: 4 },
  nextButton: { borderRadius: 16, shadowColor: '#FF4D8D', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 8 },
  nextButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 18, borderRadius: 16 },
  nextButtonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '800', letterSpacing: 0.5 },
  skipLinkText: { fontSize: 14, fontWeight: '500', textAlign: 'center', paddingVertical: 12 },
  termsText: { fontSize: 10, textAlign: 'center', marginTop: -8 },
});
