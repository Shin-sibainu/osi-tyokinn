import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { FullColorPicker } from '@/components/ui/icon-picker';
import { SavingsProgress } from '@/components/ui/progress-bar';
import {
  BorderRadius,
  CategoryColors,
  Fonts,
  Spacing,
  Typography,
} from '@/constants/theme';
import { useSelectedOshiContext } from '@/contexts/selected-oshi-context';
import { useGoals } from '@/hooks/use-goals';
import { useOshi, useOshiMutations } from '@/hooks/use-oshi';
import { useThemeColors } from '@/hooks/use-theme-colors';

export default function OshiDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const { oshi, loading, refetch } = useOshi(id);
  const { oshis, setSelectedOshiId, setSelectedGoalId, refetchOshis } = useSelectedOshiContext();
  const { goals, refetch: refetchGoals } = useGoals(id);
  const { deleteOshi, updateOshi } = useOshiMutations();

  const [refreshing, setRefreshing] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showOshiPicker, setShowOshiPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showNameEdit, setShowNameEdit] = useState(false);
  const [editedName, setEditedName] = useState('');

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetch(), refetchGoals()]);
    setRefreshing(false);
  }, [refetch, refetchGoals]);

  useFocusEffect(
    useCallback(() => {
      refetch();
      refetchGoals();
      refetchOshis();
      // この推しを選択中として保存（ホーム画面と同期）
      if (id) {
        setSelectedOshiId(id);
      }
    }, [refetch, refetchGoals, refetchOshis, id, setSelectedOshiId])
  );

  const handleDelete = () => {
    Alert.alert(
      '推しを削除',
      'この推しを削除しますか？関連する目標と貯金記録もすべて削除されます。',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: async () => {
            // deleteOshiが内部で画像の削除も行う
            const success = await deleteOshi(id!);
            if (success) {
              router.back();
            }
          },
        },
      ]
    );
  };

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
      setUploadingImage(true);
      
      // updateOshiが内部で古い画像の削除と新しい画像のローカル保存を行う
      const updated = await updateOshi(id!, { image_url: result.assets[0].uri });
      if (updated) {
        refetch();
      } else {
        Alert.alert('エラー', '画像の保存に失敗しました');
      }
      
      setUploadingImage(false);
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
      setUploadingImage(true);
      
      // updateOshiが内部で古い画像の削除と新しい画像のローカル保存を行う
      const updated = await updateOshi(id!, { image_url: result.assets[0].uri });
      if (updated) {
        refetch();
      } else {
        Alert.alert('エラー', '画像の保存に失敗しました');
      }
      
      setUploadingImage(false);
    }
  };

  const showImageOptions = () => {
    if (uploadingImage) return;
    
    const options: any[] = [
      { text: 'キャンセル', style: 'cancel' as const },
      { text: 'カメラで撮影', onPress: takePhoto },
      { text: 'ライブラリから選択', onPress: pickImage },
    ];

    if (oshi?.image_url) {
      options.splice(1, 0, {
        text: '画像を削除',
        style: 'destructive' as const,
        onPress: async () => {
          setUploadingImage(true);
          // updateOshiがimage_url: nullを受け取ると古い画像を削除する
          await updateOshi(id!, { image_url: null });
          refetch();
          setUploadingImage(false);
        },
      });
    }

    Alert.alert(
      '画像を変更',
      '推しの画像を設定しましょう',
      options
    );
  };

  const formatAmount = (amount: number) => {
    return `¥${amount.toLocaleString('ja-JP')}`;
  };

  const handleColorChange = async (color: string) => {
    const updated = await updateOshi(id!, { color });
    if (updated) {
      refetch();
      refetchOshis();
    }
  };

  const handleNameEdit = () => {
    setEditedName(oshi?.name || '');
    setShowNameEdit(true);
  };

  const handleNameSave = async () => {
    const trimmedName = editedName.trim();
    if (!trimmedName) {
      Alert.alert('エラー', '名前を入力してください');
      return;
    }

    const updated = await updateOshi(id!, { name: trimmedName });
    if (updated) {
      refetch();
      refetchOshis();
      setShowNameEdit(false);
    }
  };

  if (loading || !oshi) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            読み込み中...
          </Text>
        </View>
      </View>
    );
  }

  const oshiColor = oshi.color || colors.primary;
  const totalSaved = goals.reduce((sum, g) => sum + g.current_amount, 0);
  const activeGoals = goals.filter((g) => g.status === 'active');
  const completedGoals = goals.filter((g) => g.status === 'completed');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ヘッダー */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.md,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <IconSymbol name="chevron.left" size={24} color={colors.text} />
        </Pressable>
        <Pressable 
          onPress={() => setShowOshiPicker(true)}
          style={({ pressed }) => [
            styles.headerTitleButton,
            { backgroundColor: oshiColor + '15', borderColor: oshiColor + '30' },
            pressed && { opacity: 0.7, transform: [{ scale: 0.98 }] },
          ]}
        >
          {oshi?.image_url ? (
            <Image
              source={{ uri: oshi.image_url }}
              style={[styles.headerAvatar, { borderColor: oshiColor }]}
              contentFit="cover"
            />
          ) : (
            <View style={[styles.headerAvatarPlaceholder, { backgroundColor: oshiColor + '30' }]}>
              <Text style={[styles.headerAvatarInitial, { color: oshiColor }]}>
                {oshi?.name?.charAt(0) || '?'}
              </Text>
            </View>
          )}
          <Text
            style={[
              styles.headerTitle,
              { color: colors.text, fontFamily: Fonts.sans },
            ]}
            numberOfLines={1}
          >
            {oshi?.name || '推し詳細'}
          </Text>
          <View style={[styles.headerDropdownIcon, { backgroundColor: oshiColor + '20' }]}>
            <Ionicons name="chevron-down" size={14} color={oshiColor} />
          </View>
        </Pressable>
        <View style={styles.headerActions}>
          <Link href="/oshi/create" asChild>
            <Pressable style={({ pressed }) => [
              styles.headerButton,
              pressed && { opacity: 0.7 },
            ]}>
              <Ionicons name="add" size={24} color={colors.primary} />
            </Pressable>
          </Link>
          <Pressable 
            onPress={handleDelete} 
            style={({ pressed }) => [
              styles.headerButton,
              pressed && { opacity: 0.7 },
            ]}
          >
            <IconSymbol name="trash" size={20} color={colors.error} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={{
          paddingBottom: insets.bottom + Spacing.xl,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
      >
        {/* プロフィールカード */}
        <Animated.View entering={FadeInDown.delay(0).duration(400)}>
          <Card style={styles.profileCard}>
            <CardContent style={styles.profileContent}>
              {/* 画像/アバター（タップで編集） */}
              <Pressable
                onPress={showImageOptions}
                disabled={uploadingImage}
                style={({ pressed }) => [
                  pressed && !uploadingImage && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                ]}
              >
                <View style={styles.avatarWrapper}>
                  {uploadingImage ? (
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: oshiColor + '20' },
                      ]}
                    >
                      <ActivityIndicator size="large" color={oshiColor} />
                    </View>
                  ) : oshi.image_url ? (
                    <Image
                      source={{ uri: oshi.image_url }}
                      style={[styles.avatarImage, { borderColor: oshiColor }]}
                      contentFit="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: oshiColor + '20' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.avatarInitial,
                          { color: oshiColor, fontFamily: Fonts.sans },
                        ]}
                      >
                        {oshi.name.charAt(0)}
                      </Text>
                    </View>
                  )}
                  {/* 編集バッジ */}
                  {!uploadingImage && (
                    <View style={[styles.editBadge, { backgroundColor: oshiColor }]}>
                      <Ionicons name="camera" size={14} color="#FFFFFF" />
                    </View>
                  )}
                </View>
              </Pressable>

              <Pressable
                onPress={handleNameEdit}
                style={({ pressed }) => [
                  styles.nameButton,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text
                  style={[
                    styles.name,
                    { color: colors.text, fontFamily: Fonts.sans },
                  ]}
                >
                  {oshi.name}
                </Text>
                <View style={[styles.nameEditBadge, { backgroundColor: colors.card }]}>
                  <Ionicons name="pencil" size={12} color={colors.textSecondary} />
                </View>
              </Pressable>
              {oshi.category && (
                <View
                  style={[
                    styles.categoryBadge,
                    { backgroundColor: oshiColor + '20' },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      { color: oshiColor, fontFamily: Fonts.sans },
                    ]}
                  >
                    {oshi.category}
                  </Text>
                </View>
              )}
              <Pressable
                onPress={() => setShowColorPicker(true)}
                style={({ pressed }) => [
                  pressed && { opacity: 0.7, transform: [{ scale: 0.95 }] },
                ]}
              >
                <View style={styles.colorIndicatorWrapper}>
                  <View
                    style={[
                      styles.colorIndicator,
                      { backgroundColor: oshiColor },
                    ]}
                  />
                  <View style={[styles.colorEditBadge, { backgroundColor: colors.card }]}>
                    <Ionicons name="pencil" size={10} color={colors.textSecondary} />
                  </View>
                </View>
              </Pressable>
            </CardContent>
          </Card>
        </Animated.View>

        {/* 統計 */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)}>
          <Card style={styles.statsCard}>
            <CardContent>
              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <Text
                    style={[
                      styles.statValue,
                      { color: oshiColor, fontFamily: Fonts.sans },
                    ]}
                  >
                    {formatAmount(totalSaved)}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      { color: colors.textSecondary, fontFamily: Fonts.sans },
                    ]}
                  >
                    合計貯金額
                  </Text>
                </View>
                <View
                  style={[styles.statDivider, { backgroundColor: colors.border }]}
                />
                <View style={styles.statItem}>
                  <Text
                    style={[
                      styles.statValue,
                      { color: colors.text, fontFamily: Fonts.sans },
                    ]}
                  >
                    {activeGoals.length}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      { color: colors.textSecondary, fontFamily: Fonts.sans },
                    ]}
                  >
                    進行中
                  </Text>
                </View>
                <View
                  style={[styles.statDivider, { backgroundColor: colors.border }]}
                />
                <View style={styles.statItem}>
                  <Text
                    style={[
                      styles.statValue,
                      { color: colors.success, fontFamily: Fonts.sans },
                    ]}
                  >
                    {completedGoals.length}
                  </Text>
                  <Text
                    style={[
                      styles.statLabel,
                      { color: colors.textSecondary, fontFamily: Fonts.sans },
                    ]}
                  >
                    達成
                  </Text>
                </View>
              </View>
            </CardContent>
          </Card>
        </Animated.View>

        {/* 目標一覧 */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <View style={styles.sectionHeader}>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.text, fontFamily: Fonts.sans },
              ]}
            >
              目標
            </Text>
            <Text
              style={[
                styles.goalCount,
                { color: colors.textSecondary, fontFamily: Fonts.sans },
              ]}
            >
              {goals.length}件
            </Text>
          </View>

          {goals.length === 0 ? (
            <Card style={styles.emptyCard}>
              <CardContent style={styles.emptyContent}>
                <IconSymbol
                  name="target"
                  size={48}
                  color={colors.textTertiary}
                />
                <Text
                  style={[
                    styles.emptyText,
                    { color: colors.textSecondary, fontFamily: Fonts.sans },
                  ]}
                >
                  この推しの目標がありません
                </Text>
                <Link href="/goal/create" asChild>
                  <Button variant="secondary" size="sm">
                    目標を作成
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <View style={styles.goalsList}>
              {goals.map((goal) => {
                const categoryColor =
                  CategoryColors[goal.category as keyof typeof CategoryColors] ||
                  oshiColor;

                return (
                  <Card
                    key={goal.id}
                    pressable
                    style={styles.goalCard}
                    onPress={() => {
                      // 目標を選択してホーム画面に遷移
                      setSelectedGoalId(goal.id);
                      router.replace('/(tabs)');
                    }}
                  >
                    <CardContent>
                          <View style={styles.goalHeader}>
                            <View
                              style={[
                                styles.goalCategoryBadge,
                                { backgroundColor: categoryColor + '20' },
                              ]}
                            >
                              <View
                                style={[
                                  styles.goalCategoryDot,
                                  { backgroundColor: categoryColor },
                                ]}
                              />
                              <Text
                                style={[
                                  styles.goalCategoryText,
                                  { color: categoryColor, fontFamily: Fonts.sans },
                                ]}
                              >
                                {goal.category === 'goods'
                                  ? 'グッズ'
                                  : goal.category === 'event'
                                  ? 'イベント'
                                  : goal.category === 'travel'
                                  ? '遠征'
                                  : 'その他'}
                              </Text>
                            </View>
                            {goal.status === 'completed' && (
                              <IconSymbol
                                name="checkmark.circle.fill"
                                size={16}
                                color={colors.success}
                              />
                            )}
                          </View>
                          <Text
                            style={[
                              styles.goalTitle,
                              { color: colors.text, fontFamily: Fonts.sans },
                            ]}
                            numberOfLines={1}
                          >
                            {goal.title}
                          </Text>
                          <SavingsProgress
                            current={goal.current_amount}
                            target={goal.target_amount}
                            color={oshiColor}
                            showAmounts={false}
                            style={{ marginTop: Spacing.sm }}
                          />
                          <Text
                            style={[
                              styles.goalProgress,
                              { color: colors.textSecondary, fontFamily: Fonts.sans },
                            ]}
                          >
                            {formatAmount(goal.current_amount)} /{' '}
                            {formatAmount(goal.target_amount)}
                          </Text>
                        </CardContent>
                  </Card>
                );
              })}
            </View>
          )}
        </Animated.View>

        {/* 新しい目標を作成 */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(400)}
          style={{ paddingHorizontal: Spacing.md, marginTop: Spacing.md }}
        >
          <Link href="/goal/create" asChild>
            <Button
              variant="outline"
              fullWidth
              icon={<IconSymbol name="plus" size={20} color={colors.primary} />}
            >
              この推しの目標を作成
            </Button>
          </Link>
        </Animated.View>
      </ScrollView>

      {/* 推し選択モーダル */}
      <Modal
        visible={showOshiPicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowOshiPicker(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={() => setShowOshiPicker(false)} style={styles.modalCloseButton}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              推しを選択
            </Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView 
            style={styles.modalContent}
            contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.lg }}
          >
            {oshis.map((o) => {
              const isSelected = o.id === id;
              const itemColor = o.color || colors.primary;
              
              return (
                <Pressable
                  key={o.id}
                  onPress={() => {
                    setShowOshiPicker(false);
                    if (o.id !== id) {
                      // 選択中の推しを保存（ホーム画面と同期）
                      setSelectedOshiId(o.id);
                      router.replace(`/oshi/${o.id}`);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.oshiPickerItem,
                    { 
                      backgroundColor: isSelected ? itemColor + '15' : colors.card,
                      borderColor: isSelected ? itemColor : colors.border,
                    },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  {o.image_url ? (
                    <Image
                      source={{ uri: o.image_url }}
                      style={[styles.oshiPickerImage, { borderColor: itemColor }]}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={[styles.oshiPickerAvatar, { backgroundColor: itemColor + '20' }]}>
                      <Text style={[styles.oshiPickerInitial, { color: itemColor }]}>
                        {o.name.charAt(0)}
                      </Text>
                    </View>
                  )}
                  <View style={styles.oshiPickerInfo}>
                    <Text 
                      style={[
                        styles.oshiPickerName, 
                        { color: colors.text, fontFamily: Fonts.sans }
                      ]}
                      numberOfLines={1}
                    >
                      {o.name}
                    </Text>
                    {o.category && (
                      <Text style={[styles.oshiPickerCategory, { color: colors.textSecondary }]}>
                        {o.category}
                      </Text>
                    )}
                  </View>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={24} color={itemColor} />
                  )}
                </Pressable>
              );
            })}

            {/* 推しを追加ボタン */}
            <Pressable
              onPress={() => {
                setShowOshiPicker(false);
                router.push('/oshi/create');
              }}
              style={({ pressed }) => [
                styles.oshiPickerAddButton,
                { backgroundColor: colors.primary },
                pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
              ]}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={[styles.oshiPickerAddButtonText, { fontFamily: Fonts.sans }]}>
                推しを追加
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>

      {/* カラー選択モーダル */}
      <FullColorPicker
        visible={showColorPicker}
        onClose={() => setShowColorPicker(false)}
        onSelect={handleColorChange}
        selectedColor={oshiColor}
      />

      {/* 名前編集モーダル */}
      <Modal
        visible={showNameEdit}
        animationType="fade"
        transparent
        onRequestClose={() => setShowNameEdit(false)}
      >
        <Pressable
          style={styles.nameEditOverlay}
          onPress={() => setShowNameEdit(false)}
        >
          <Pressable style={[styles.nameEditModal, { backgroundColor: colors.card }]}>
            <Text style={[styles.nameEditTitle, { color: colors.text, fontFamily: Fonts.sans }]}>
              推しの名前を編集
            </Text>
            <TextInput
              style={[
                styles.nameEditInput,
                {
                  backgroundColor: colors.input,
                  color: colors.text,
                  borderColor: colors.border,
                  fontFamily: Fonts.sans,
                },
              ]}
              value={editedName}
              onChangeText={setEditedName}
              placeholder="推しの名前"
              placeholderTextColor={colors.textTertiary}
              autoFocus
              maxLength={50}
            />
            <View style={styles.nameEditButtons}>
              <Pressable
                onPress={() => setShowNameEdit(false)}
                style={({ pressed }) => [
                  styles.nameEditButton,
                  { backgroundColor: colors.muted },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[styles.nameEditButtonText, { color: colors.text }]}>
                  キャンセル
                </Text>
              </Pressable>
              <Pressable
                onPress={handleNameSave}
                style={({ pressed }) => [
                  styles.nameEditButton,
                  { backgroundColor: oshiColor },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Text style={[styles.nameEditButtonText, { color: '#FFFFFF' }]}>
                  保存
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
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
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: Spacing.sm,
    position: 'absolute',
    left: Spacing.sm,
    zIndex: 10,
  },
  headerTitle: {
    ...Typography.bodyBold,
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    position: 'absolute',
    right: Spacing.sm,
    zIndex: 10,
  },
  headerButton: {
    padding: Spacing.sm,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...Typography.body,
  },
  profileCard: {
    margin: Spacing.md,
  },
  profileContent: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
  },
  avatarInitial: {
    fontSize: 40,
    fontWeight: '700',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#1E1E1E',
  },
  nameButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  name: {
    ...Typography.h2,
  },
  nameEditBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    marginTop: Spacing.sm,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '500',
  },
  colorIndicatorWrapper: {
    position: 'relative',
    marginTop: Spacing.md,
  },
  colorIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  colorEditBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    marginHorizontal: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    ...Typography.h3,
    fontWeight: '700',
  },
  statLabel: {
    ...Typography.small,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.h3,
  },
  goalCount: {
    ...Typography.caption,
  },
  emptyCard: {
    marginHorizontal: Spacing.md,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyText: {
    ...Typography.body,
  },
  goalsList: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  goalCard: {
    marginBottom: 0,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  goalCategoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  goalCategoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  goalCategoryText: {
    ...Typography.small,
    fontWeight: '500',
  },
  goalTitle: {
    ...Typography.bodyBold,
  },
  goalProgress: {
    ...Typography.small,
    marginTop: Spacing.xs,
    textAlign: 'right',
  },
  // Header Title Button
  headerTitleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    maxWidth: 180,
  },
  headerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
  },
  headerAvatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarInitial: {
    fontSize: 14,
    fontWeight: '700',
  },
  headerDropdownIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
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
    padding: Spacing.md,
  },
  // Oshi Picker Item
  oshiPickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  oshiPickerImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
  },
  oshiPickerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  oshiPickerInitial: {
    fontSize: 20,
    fontWeight: '700',
  },
  oshiPickerInfo: {
    flex: 1,
  },
  oshiPickerName: {
    fontSize: 16,
    fontWeight: '600',
  },
  oshiPickerCategory: {
    fontSize: 12,
    marginTop: 2,
  },
  oshiPickerAddButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 14,
    borderRadius: BorderRadius.lg,
    marginTop: Spacing.lg,
    gap: Spacing.xs,
  },
  oshiPickerAddButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  // 名前編集モーダル
  nameEditOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  nameEditModal: {
    width: '100%',
    maxWidth: 340,
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
  },
  nameEditTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  nameEditInput: {
    fontSize: 16,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  nameEditButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  nameEditButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  nameEditButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
