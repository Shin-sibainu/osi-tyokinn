/**
 * カテゴリ編集モーダル
 * カテゴリの追加・編集・削除を行う
 */

import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts } from '@/constants/theme';
import { SavingCategory, AVAILABLE_ICONS, AVAILABLE_COLORS } from '@/types/local-database';
import { IconPicker, ColorPicker } from '@/components/ui/icon-picker';

interface CategoryFormData {
  label: string;
  icon: string;
  color: string;
  amount: number;
}

interface CategoryEditModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (data: CategoryFormData) => void;
  onDelete?: () => void;
  initialData?: SavingCategory;
  isEditing?: boolean;
  loading?: boolean;
}

export function CategoryEditModal({
  visible,
  onClose,
  onSave,
  onDelete,
  initialData,
  isEditing = false,
  loading = false,
}: CategoryEditModalProps) {
  const colors = useThemeColors();

  const [label, setLabel] = useState('');
  const [icon, setIcon] = useState<string>('star');
  const [color, setColor] = useState<string>('#FF4D8D');
  const [amount, setAmount] = useState('');

  const [showIconPicker, setShowIconPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // 初期データをセット
  useEffect(() => {
    if (initialData) {
      setLabel(initialData.label);
      setIcon(initialData.icon);
      setColor(initialData.color);
      setAmount(initialData.amount > 0 ? initialData.amount.toString() : '');
    } else {
      // 新規作成時はリセット
      setLabel('');
      setIcon('star');
      setColor('#FF4D8D');
      setAmount('');
    }
  }, [initialData, visible]);

  const handleSave = () => {
    if (!label.trim()) {
      Alert.alert('エラー', 'カテゴリ名を入力してください');
      return;
    }

    const numAmount = amount ? Number(amount.replace(/,/g, '')) : 0;

    onSave({
      label: label.trim(),
      icon,
      color,
      amount: numAmount,
    });
  };

  const handleDelete = () => {
    Alert.alert(
      'カテゴリを削除',
      'このカテゴリを削除しますか？',
      [
        { text: 'キャンセル', style: 'cancel' },
        {
          text: '削除',
          style: 'destructive',
          onPress: () => {
            onDelete?.();
          },
        },
      ]
    );
  };

  const formatAmount = (value: string) => {
    const num = value.replace(/[^0-9]/g, '');
    if (!num) return '';
    return Number(num).toLocaleString('ja-JP');
  };

  const handleAmountChange = (text: string) => {
    const numericValue = text.replace(/[^0-9]/g, '');
    setAmount(numericValue ? formatAmount(numericValue) : '');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        {/* ヘッダー */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Pressable onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>
            {isEditing ? 'カテゴリを編集' : '新しいカテゴリ'}
          </Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
        >
          {/* プレビュー */}
          <View style={styles.previewSection}>
            <View
              style={[
                styles.previewCard,
                { backgroundColor: colors.card },
              ]}
            >
              <Pressable
                onPress={() => setShowIconPicker(true)}
                style={[
                  styles.previewIcon,
                  { backgroundColor: color + '20' },
                ]}
              >
                <Ionicons name={icon as any} size={32} color={color} />
                <View style={[styles.editBadge, { backgroundColor: colors.backgroundSecondary }]}>
                  <Ionicons name="pencil" size={10} color={colors.textSecondary} />
                </View>
              </Pressable>
              <Text style={[styles.previewLabel, { color: colors.text }]}>
                {label || 'カテゴリ名'}
              </Text>
              <Text style={[styles.previewAmount, { color: colors.textSecondary }]}>
                ¥{amount ? Number(amount.replace(/,/g, '')).toLocaleString() : '0'}
              </Text>
            </View>
          </View>

          {/* カテゴリ名 */}
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>
              カテゴリ名
            </Text>
            <View style={[styles.inputCard, { backgroundColor: colors.card }]}>
              <TextInput
                style={[styles.textInput, { color: colors.text }]}
                placeholder="例: ライブ配信"
                placeholderTextColor={colors.textTertiary}
                value={label}
                onChangeText={setLabel}
                maxLength={20}
              />
            </View>
          </View>

          {/* 金額 */}
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>
              金額
            </Text>
            <View style={[styles.inputCard, { backgroundColor: colors.card }]}>
              <View style={styles.amountInputContainer}>
                <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>
                  ¥
                </Text>
                <TextInput
                  style={[styles.amountInput, { color: colors.text }]}
                  placeholder="1,000"
                  placeholderTextColor={colors.textTertiary}
                  value={amount}
                  onChangeText={handleAmountChange}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* アイコン選択 */}
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>
              アイコン
            </Text>
            <Pressable
              onPress={() => setShowIconPicker(true)}
              style={[styles.selectorButton, { backgroundColor: colors.card }]}
            >
              <View style={[styles.iconPreview, { backgroundColor: color + '20' }]}>
                <Ionicons name={icon as any} size={20} color={color} />
              </View>
              <Text style={[styles.selectorText, { color: colors.text }]}>
                アイコンを選択
              </Text>
              <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* カラー選択 */}
          <View style={styles.inputSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>
              カラー
            </Text>
            <View style={styles.colorSelector}>
              {AVAILABLE_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={[
                    styles.colorOption,
                    { backgroundColor: c },
                    color === c && styles.colorOptionSelected,
                  ]}
                >
                  {color === c && (
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                  )}
                </Pressable>
              ))}
            </View>
          </View>

          {/* 保存ボタン */}
          <Pressable
            onPress={handleSave}
            disabled={loading}
            style={({ pressed }) => [
              styles.saveButton,
              { backgroundColor: colors.primary },
              pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
              loading && { opacity: 0.5 },
            ]}
          >
            <Text style={styles.saveButtonText}>
              {loading ? '保存中...' : isEditing ? '変更を保存' : 'カテゴリを追加'}
            </Text>
          </Pressable>

          {/* 削除ボタン（編集時のみ） */}
          {isEditing && onDelete && (
            <Pressable
              onPress={handleDelete}
              style={[styles.deleteButton, { backgroundColor: colors.errorLight }]}
            >
              <Ionicons name="trash" size={18} color={colors.error} />
              <Text style={[styles.deleteButtonText, { color: colors.error }]}>
                このカテゴリを削除
              </Text>
            </Pressable>
          )}
        </ScrollView>
      </View>

      {/* アイコンピッカー */}
      <IconPicker
        visible={showIconPicker}
        onClose={() => setShowIconPicker(false)}
        onSelect={setIcon}
        selectedIcon={icon}
        selectedColor={color}
      />

      {/* カラーピッカー */}
      <ColorPicker
        visible={showColorPicker}
        onClose={() => setShowColorPicker(false)}
        onSelect={setColor}
        selectedColor={color}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  headerPlaceholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  // プレビュー
  previewSection: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  previewCard: {
    alignItems: 'center',
    padding: Spacing.lg,
    borderRadius: 20,
    minWidth: 140,
  },
  previewIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
    position: 'relative',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewLabel: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.sans,
    marginBottom: 4,
  },
  previewAmount: {
    fontSize: 14,
    fontFamily: 'monospace',
  },
  // 入力セクション
  inputSection: {
    gap: Spacing.sm,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  inputCard: {
    borderRadius: 12,
    padding: Spacing.md,
  },
  textInput: {
    fontSize: 16,
    fontWeight: '500',
    fontFamily: Fonts.sans,
    padding: 0,
  },
  amountInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: 20,
    fontWeight: '600',
    marginRight: 8,
  },
  amountInput: {
    fontSize: 20,
    fontWeight: '600',
    fontFamily: 'monospace',
    flex: 1,
    padding: 0,
  },
  // セレクター
  selectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: 12,
    gap: Spacing.sm,
  },
  iconPreview: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    fontFamily: Fonts.sans,
  },
  // カラーセレクター
  colorSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  colorOption: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorOptionSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  // 保存ボタン
  saveButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: Spacing.lg,
  },
  saveButtonText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: Fonts.sans,
  },
  // 削除ボタン
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: 12,
    marginTop: Spacing.md,
  },
  deleteButtonText: {
    fontSize: 15,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
});
