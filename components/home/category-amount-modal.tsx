/**
 * カテゴリ金額設定モーダル
 * ホーム画面から直接開いてカテゴリの金額を設定できる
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { Spacing, Fonts, BorderRadius } from '@/constants/theme';
import { SavingCategory } from '@/types/local-database';
import { CategoryEditModal } from '@/components/category-edit-modal';

interface CategoryAmountModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (categories: SavingCategory[]) => Promise<boolean>;
  categories: SavingCategory[];
  loading?: boolean;
}

export function CategoryAmountModal({
  visible,
  onClose,
  onSave,
  categories,
  loading = false,
}: CategoryAmountModalProps) {
  const colors = useThemeColors();
  const [editingCategories, setEditingCategories] = useState<SavingCategory[]>([]);
  const [saving, setSaving] = useState(false);

  // カテゴリ追加/編集モーダル用
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SavingCategory | null>(null);

  // 初期データをセット & モーダルが閉じたらリセット
  useEffect(() => {
    if (visible) {
      setEditingCategories(categories.map((cat) => ({ ...cat })));
      setHideParentModal(false);
    } else {
      // モーダルが閉じたらすべてリセット
      setShowCategoryForm(false);
      setEditingCategory(null);
      setHideParentModal(false);
    }
  }, [visible, categories]);

  const handleCategoryAmountChange = (categoryId: string, value: string) => {
    const numericValue = value.replace(/[^0-9]/g, '');
    const amount = numericValue ? Number(numericValue) : 0;
    setEditingCategories((prev) =>
      prev.map((cat) => (cat.id === categoryId ? { ...cat, amount } : cat))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    const validCategories = editingCategories.filter((cat) => cat.amount > 0);
    const success = await onSave(validCategories);
    setSaving(false);
    if (success) {
      onClose();
    }
  };

  // 親モーダルを一時的に非表示にするフラグ
  const [hideParentModal, setHideParentModal] = useState(false);

  const handleEditCategory = (category: SavingCategory) => {
    setEditingCategory(category);
    setHideParentModal(true);
    setTimeout(() => {
      setShowCategoryForm(true);
    }, 100);
  };

  const handleAddNewCategory = () => {
    setEditingCategory(null);
    setHideParentModal(true);
    setTimeout(() => {
      setShowCategoryForm(true);
    }, 100);
  };

  const handleCategoryFormSave = (data: { label: string; icon: string; color: string; amount: number }) => {
    if (editingCategory) {
      // 編集
      setEditingCategories((prev) =>
        prev.map((cat) =>
          cat.id === editingCategory.id
            ? { ...cat, label: data.label, icon: data.icon, color: data.color, amount: data.amount }
            : cat
        )
      );
    } else {
      // 新規追加
      const newCategory: SavingCategory = {
        id: `custom_${Date.now()}`,
        label: data.label,
        icon: data.icon,
        color: data.color,
        amount: data.amount,
      };
      setEditingCategories((prev) => [...prev, newCategory]);
    }
  };

  const handleCategoryFormDelete = () => {
    if (editingCategory) {
      setEditingCategories((prev) => prev.filter((c) => c.id !== editingCategory.id));
    }
  };

  const closeCategoryForm = () => {
    setShowCategoryForm(false);
    setEditingCategory(null);
    // 親モーダルを再表示
    setTimeout(() => {
      setHideParentModal(false);
    }, 100);
  };

  return (
    <>
      <Modal
        visible={visible && !hideParentModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={onClose}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
            <Pressable onPress={onClose}>
              <Text style={[styles.modalCancel, { color: colors.textSecondary }]}>
                キャンセル
              </Text>
            </Pressable>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              カテゴリ金額設定
            </Text>
            <Pressable onPress={handleSave} disabled={saving || loading}>
              <Text
                style={[
                  styles.modalSave,
                  { color: colors.primary },
                  (saving || loading) && { opacity: 0.5 },
                ]}
              >
                {saving ? '保存中...' : '保存'}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.modalContent}
            contentContainerStyle={{ padding: Spacing.md, paddingBottom: 100 }}
          >
            <Text style={[styles.modalHint, { color: colors.textSecondary }]}>
              イベントごとに貯金する金額を設定してください。{'\n'}
              0円のカテゴリは貯金画面に表示されません。{'\n'}
              カードをタップするとアイコンや色を編集できます。
            </Text>

            <View style={styles.editCategoryGrid}>
              {editingCategories.map((category) => (
                <Pressable
                  key={category.id}
                  onPress={() => handleEditCategory(category)}
                  style={({ pressed }) => [
                    styles.editCategoryCard,
                    { backgroundColor: colors.card },
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  {/* 削除ボタン */}
                  <Pressable
                    onPress={() => {
                      setEditingCategories((prev) => prev.filter((c) => c.id !== category.id));
                    }}
                    style={({ pressed }) => [
                      styles.categoryDeleteButton,
                      { backgroundColor: colors.backgroundSecondary },
                      pressed && { opacity: 0.7 },
                    ]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close" size={14} color={colors.textSecondary} />
                  </Pressable>

                  <View style={styles.editCategoryHeader}>
                    <View
                      style={[
                        styles.editCategoryIcon,
                        { backgroundColor: category.color + '20' },
                      ]}
                    >
                      <Ionicons
                        name={category.icon as any}
                        size={18}
                        color={category.color}
                      />
                    </View>
                    <Text
                      style={[styles.editCategoryLabel, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {category.label}
                    </Text>
                  </View>
                  <View style={styles.editCategoryAmountRow}>
                    <Text
                      style={[styles.editCategoryCurrency, { color: colors.textSecondary }]}
                    >
                      ¥
                    </Text>
                    <TextInput
                      style={[styles.editCategoryAmountInput, { color: colors.text }]}
                      placeholder="0"
                      placeholderTextColor={colors.textTertiary}
                      value={category.amount > 0 ? category.amount.toLocaleString() : ''}
                      onChangeText={(text) =>
                        handleCategoryAmountChange(category.id, text)
                      }
                      keyboardType="numeric"
                    />
                  </View>
                </Pressable>
              ))}

              {/* カテゴリ追加ボタン */}
              <Pressable
                onPress={handleAddNewCategory}
                style={({ pressed }) => [
                  styles.addCategoryCard,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <View style={[styles.addCategoryIcon, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="add" size={24} color={colors.primary} />
                </View>
                <Text style={[styles.addCategoryText, { color: colors.primary }]}>
                  カテゴリを追加
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* カテゴリ追加/編集モーダル */}
      <CategoryEditModal
        visible={showCategoryForm}
        onClose={closeCategoryForm}
        onSave={(data) => {
          handleCategoryFormSave(data);
          closeCategoryForm();
        }}
        onDelete={editingCategory ? () => {
          handleCategoryFormDelete();
          closeCategoryForm();
        } : undefined}
        initialData={editingCategory || undefined}
        isEditing={!!editingCategory}
      />
    </>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
  },
  modalCancel: {
    fontSize: 16,
    fontFamily: Fonts.sans,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: Fonts.sans,
  },
  modalSave: {
    fontSize: 16,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
  modalContent: {
    flex: 1,
  },
  modalHint: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: Spacing.lg,
    fontFamily: Fonts.sans,
  },
  editCategoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  editCategoryCard: {
    width: '31%',
    borderRadius: 16,
    padding: 12,
    minHeight: 100,
    position: 'relative',
  },
  categoryDeleteButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  editCategoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    marginTop: 4,
  },
  editCategoryIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editCategoryLabel: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
    fontFamily: Fonts.sans,
  },
  editCategoryAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  editCategoryCurrency: {
    fontSize: 12,
    fontWeight: '600',
  },
  editCategoryAmountInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    padding: 0,
    fontFamily: Fonts.mono,
  },
  addCategoryCard: {
    width: '31%',
    borderRadius: 16,
    padding: 12,
    minHeight: 100,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addCategoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCategoryText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: Fonts.sans,
  },
});
