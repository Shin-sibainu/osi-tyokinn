import { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

import { useThemeColors } from '@/hooks/use-theme-colors';
import { useOshiMutations } from '@/hooks/use-oshi';
import { useSelectedOshiContext } from '@/contexts/selected-oshi-context';
import { useIsPro } from '@/hooks/use-subscription';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Spacing, Typography, Fonts, BorderRadius } from '@/constants/theme';

// 無料ユーザーの推し登録上限
const FREE_OSHI_LIMIT = 2;

const PRESET_COLORS = [
  '#FF6B9D', // ピンク
  '#FF8A65', // オレンジ
  '#FFD54F', // イエロー
  '#81C784', // グリーン
  '#4FC3F7', // ライトブルー
  '#7986CB', // インディゴ
  '#BA68C8', // パープル
  '#F06292', // ピンク2
  '#90A4AE', // グレー
  '#A1887F', // ブラウン
];

const CATEGORIES = [
  'アイドル',
  'アニメ',
  '声優',
  'ゲーム',
  'バンド',
  'YouTuber',
  'スポーツ',
  'その他',
];

export default function CreateOshiScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { createOshi, loading } = useOshiMutations();
  const { oshis } = useSelectedOshiContext();
  const { isPro, isLoading: isLoadingPro } = useIsPro();

  const [name, setName] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [category, setCategory] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // 無料ユーザーが上限に達しているかチェック
  const isLimitReached = !isPro && oshis.length >= FREE_OSHI_LIMIT;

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

  const takePhoto = async () => {
    const { status: existingStatus } = await ImagePicker.getCameraPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      Alert.alert(
        'カメラへのアクセス',
        '推しの画像を撮影するには、設定アプリからカメラへのアクセスを許可してください。',
        [
          { text: 'キャンセル', style: 'cancel' },
          { text: '設定を開く', onPress: openSettings },
        ]
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      '画像を選択',
      '推しの画像を設定しましょう',
      [
        { text: 'キャンセル', style: 'cancel' },
        { text: 'カメラで撮影', onPress: takePhoto },
        { text: 'ライブラリから選択', onPress: pickImage },
      ]
    );
  };

  const removeImage = () => {
    setImageUri(null);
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
      category,
      image_url: imageUri, // 選択した画像URIをそのまま渡す（hookがローカル保存する）
    });

    setUploading(false);

    if (result) {
      // 新しい推しの詳細ページに遷移
      router.replace(`/oshi/${result.id}`);
    } else {
      Alert.alert('エラー', '推しの登録に失敗しました');
    }
  };

  const isLoading = loading || uploading;

  // 制限に達している場合はペイウォール誘導画面を表示
  if (isLimitReached && !isLoadingPro) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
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
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <IconSymbol name="xmark" size={24} color={colors.text} />
          </Pressable>
          <Text
            style={[
              styles.headerTitle,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
          >
            推しを登録
          </Text>
          <View style={styles.placeholder} />
        </View>

        {/* プレミアム誘導 */}
        <View style={styles.limitContainer}>
          <LinearGradient
            colors={[colors.primary + '20', colors.background]}
            style={styles.limitGradient}
          >
            <View style={styles.limitIconContainer}>
              <Ionicons name="heart" size={64} color={colors.primary} />
              <View style={styles.limitBadge}>
                <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
              </View>
            </View>
            
            <Text style={[styles.limitTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              推しの登録上限に達しました
            </Text>
            
            <Text style={[styles.limitDescription, { color: colors.textSecondary, fontFamily: Fonts.sans }]}>
              無料プランでは推しを{FREE_OSHI_LIMIT}人まで登録できます。{'\n'}
              プレミアムにアップグレードして、{'\n'}
              複数の推しを管理しましょう！
            </Text>

            <View style={styles.limitFeatures}>
              <View style={styles.limitFeatureItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={[styles.limitFeatureText, { color: colors.text, fontFamily: Fonts.sans }]}>
                  推しを無制限に登録
                </Text>
              </View>
              <View style={styles.limitFeatureItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={[styles.limitFeatureText, { color: colors.text, fontFamily: Fonts.sans }]}>
                  限定テーマ・テンプレート
                </Text>
              </View>
              <View style={styles.limitFeatureItem}>
                <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                <Text style={[styles.limitFeatureText, { color: colors.text, fontFamily: Fonts.sans }]}>
                  クラウドバックアップ
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => router.push('/paywall')}
              style={({ pressed }) => [
                styles.upgradeButton,
                { backgroundColor: colors.primary },
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons name="diamond" size={20} color="#FFFFFF" />
              <Text style={[styles.upgradeButtonText, { fontFamily: Fonts.sans }]}>
                プレミアムにアップグレード
              </Text>
            </Pressable>
          </LinearGradient>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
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
        <Pressable onPress={() => router.back()} style={styles.backButton} disabled={isLoading}>
          <IconSymbol name="xmark" size={24} color={colors.text} />
        </Pressable>
        <Text
          style={[
            styles.headerTitle,
            { color: colors.text, fontFamily: Fonts.sans },
          ]}
        >
          推しを登録
        </Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* 画像選択・プレビュー */}
        <View style={styles.previewSection}>
          <Pressable
            onPress={showImageOptions}
            disabled={isLoading}
            style={({ pressed }) => [
              styles.imagePickerContainer,
              pressed && !isLoading && { opacity: 0.8, transform: [{ scale: 0.98 }] },
            ]}
          >
            {imageUri ? (
              <View style={styles.imageWrapper}>
                <Image
                  source={{ uri: imageUri }}
                  style={[styles.previewImage, { borderColor: selectedColor }]}
                  contentFit="cover"
                />
                {/* 削除ボタン */}
                <Pressable
                  onPress={removeImage}
                  disabled={isLoading}
                  style={[styles.removeImageButton, { backgroundColor: colors.error }]}
                >
                  <Ionicons name="close" size={16} color="#FFFFFF" />
                </Pressable>
                {/* 編集アイコン */}
                <View style={[styles.editBadge, { backgroundColor: selectedColor }]}>
                  <Ionicons name="camera" size={16} color="#FFFFFF" />
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.previewAvatar,
                  { backgroundColor: selectedColor + '20', borderColor: selectedColor + '40' },
                ]}
              >
                {name ? (
                  <Text
                    style={[
                      styles.previewInitial,
                      { color: selectedColor, fontFamily: Fonts.sans },
                    ]}
                  >
                    {name.charAt(0)}
                  </Text>
                ) : (
                  <View style={styles.cameraIconContainer}>
                    <Ionicons name="camera" size={32} color={selectedColor} />
                    <Text style={[styles.addImageText, { color: selectedColor }]}>
                      画像を追加
                    </Text>
                  </View>
                )}
              </View>
            )}
          </Pressable>
          
          <Text
            style={[
              styles.previewName,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
          >
            {name || '推しの名前'}
          </Text>
          {category && (
            <Text
              style={[
                styles.previewCategory,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              {category}
            </Text>
          )}
        </View>

        {/* 名前入力 */}
        <View style={styles.section}>
          <Input
            label="推しの名前"
            placeholder="例：山田太郎"
            value={name}
            onChangeText={setName}
            editable={!isLoading}
          />
        </View>

        {/* カラー選択 */}
        <View style={styles.section}>
          <Text
            style={[
              styles.label,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
          >
            推しカラー
          </Text>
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
                {selectedColor === color && (
                  <IconSymbol name="checkmark" size={20} color="#FFFFFF" />
                )}
              </Pressable>
            ))}
          </View>
        </View>

        {/* カテゴリ選択 */}
        <View style={styles.section}>
          <Text
            style={[
              styles.label,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
          >
            カテゴリ（任意）
          </Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => !isLoading && setCategory(isSelected ? null : cat)}
                  style={[
                    styles.categoryItem,
                    {
                      backgroundColor: isSelected
                        ? selectedColor + '20'
                        : colors.backgroundSecondary,
                      borderColor: isSelected ? selectedColor : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      {
                        color: isSelected ? selectedColor : colors.textSecondary,
                        fontFamily: Fonts.sans,
                      },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 登録ボタン */}
        <View style={styles.buttonContainer}>
          {isLoading ? (
            <View style={[styles.loadingButton, { backgroundColor: colors.primary }]}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.loadingButtonText}>
                {uploading ? 'アップロード中...' : '登録中...'}
              </Text>
            </View>
          ) : (
            <Button
              variant="primary"
              fullWidth
              onPress={handleCreate}
              loading={loading}
            >
              推しを登録
            </Button>
          )}
        </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: Spacing.xs,
  },
  headerTitle: {
    ...Typography.bodyBold,
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
    padding: Spacing.md,
  },
  previewSection: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  imagePickerContainer: {
    marginBottom: Spacing.md,
  },
  imageWrapper: {
    position: 'relative',
  },
  previewImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
  },
  removeImageButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#1E1E1E',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#1E1E1E',
  },
  previewAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  cameraIconContainer: {
    alignItems: 'center',
    gap: 4,
  },
  addImageText: {
    fontSize: 12,
    fontWeight: '600',
  },
  previewInitial: {
    fontSize: 48,
    fontWeight: '700',
  },
  previewName: {
    ...Typography.h2,
  },
  previewCategory: {
    ...Typography.caption,
    marginTop: 4,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.caption,
    fontWeight: '500',
    marginBottom: Spacing.sm,
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  colorItem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorItemSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  categoryItem: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '500',
  },
  buttonContainer: {
    marginTop: Spacing.md,
  },
  loadingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: BorderRadius.lg,
  },
  loadingButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  // Limit reached styles
  limitContainer: {
    flex: 1,
  },
  limitGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  limitIconContainer: {
    position: 'relative',
    marginBottom: Spacing.lg,
  },
  limitBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6B7280',
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitTitle: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  limitDescription: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: Spacing.xl,
  },
  limitFeatures: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  limitFeatureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  limitFeatureText: {
    fontSize: 15,
    fontWeight: '500',
  },
  upgradeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingVertical: 16,
    borderRadius: BorderRadius.lg,
    shadowColor: '#FF6B9D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  upgradeButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});
