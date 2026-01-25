/**
 * カスタム貯金カテゴリ管理フック
 */

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SavingCategory,
  CustomSavingCategory,
  DEFAULT_SAVING_CATEGORIES,
  STORAGE_KEYS,
} from '@/types/local-database';

// UUID生成
function generateUUID(): string {
  return 'custom_' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getCurrentTimestamp(): string {
  return new Date().toISOString();
}

// カスタムカテゴリのストレージ操作
export const customCategoryStorage = {
  async getAll(): Promise<CustomSavingCategory[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CUSTOM_CATEGORIES);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('[CustomCategories] Error getting categories:', error);
      return [];
    }
  },

  async create(
    data: Omit<CustomSavingCategory, 'id' | 'isCustom' | 'created_at' | 'updated_at'>
  ): Promise<CustomSavingCategory> {
    try {
      const categories = await this.getAll();
      const now = getCurrentTimestamp();
      const newCategory: CustomSavingCategory = {
        ...data,
        id: generateUUID(),
        isCustom: true,
        created_at: now,
        updated_at: now,
      };
      categories.push(newCategory);
      await AsyncStorage.setItem(
        STORAGE_KEYS.CUSTOM_CATEGORIES,
        JSON.stringify(categories)
      );
      return newCategory;
    } catch (error) {
      console.error('[CustomCategories] Error creating category:', error);
      throw error;
    }
  },

  async update(
    id: string,
    data: Partial<Omit<CustomSavingCategory, 'id' | 'isCustom' | 'created_at' | 'updated_at'>>
  ): Promise<CustomSavingCategory | null> {
    try {
      const categories = await this.getAll();
      const index = categories.findIndex((c) => c.id === id);
      if (index === -1) return null;

      const updated: CustomSavingCategory = {
        ...categories[index],
        ...data,
        updated_at: getCurrentTimestamp(),
      };
      categories[index] = updated;
      await AsyncStorage.setItem(
        STORAGE_KEYS.CUSTOM_CATEGORIES,
        JSON.stringify(categories)
      );
      return updated;
    } catch (error) {
      console.error('[CustomCategories] Error updating category:', error);
      throw error;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const categories = await this.getAll();
      const filtered = categories.filter((c) => c.id !== id);
      if (filtered.length === categories.length) return false;
      await AsyncStorage.setItem(
        STORAGE_KEYS.CUSTOM_CATEGORIES,
        JSON.stringify(filtered)
      );
      return true;
    } catch (error) {
      console.error('[CustomCategories] Error deleting category:', error);
      throw error;
    }
  },
};

/**
 * カスタムカテゴリ一覧を取得するフック
 */
export function useCustomCategories() {
  const [customCategories, setCustomCategories] = useState<CustomSavingCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCategories = useCallback(async () => {
    try {
      const data = await customCategoryStorage.getAll();
      setCustomCategories(data);
    } catch (error) {
      console.error('Failed to fetch custom categories:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    customCategories,
    loading,
    refetch: fetchCategories,
  };
}

/**
 * デフォルト + カスタムカテゴリを統合して取得するフック
 */
export function useAllCategories() {
  const { customCategories, loading, refetch } = useCustomCategories();

  // デフォルトカテゴリとカスタムカテゴリを統合
  const allCategories: SavingCategory[] = [
    ...DEFAULT_SAVING_CATEGORIES,
    ...customCategories,
  ];

  return {
    categories: allCategories,
    defaultCategories: DEFAULT_SAVING_CATEGORIES,
    customCategories,
    loading,
    refetch,
  };
}

/**
 * カスタムカテゴリの作成・更新・削除を行うフック
 */
export function useCustomCategoryMutations() {
  const [loading, setLoading] = useState(false);

  const createCategory = useCallback(
    async (
      data: Omit<CustomSavingCategory, 'id' | 'isCustom' | 'created_at' | 'updated_at'>
    ): Promise<CustomSavingCategory | null> => {
      setLoading(true);
      try {
        const category = await customCategoryStorage.create(data);
        return category;
      } catch (error) {
        console.error('Failed to create category:', error);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateCategory = useCallback(
    async (
      id: string,
      data: Partial<Omit<CustomSavingCategory, 'id' | 'isCustom' | 'created_at' | 'updated_at'>>
    ): Promise<CustomSavingCategory | null> => {
      setLoading(true);
      try {
        const category = await customCategoryStorage.update(id, data);
        return category;
      } catch (error) {
        console.error('Failed to update category:', error);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const deleteCategory = useCallback(async (id: string): Promise<boolean> => {
    setLoading(true);
    try {
      return await customCategoryStorage.delete(id);
    } catch (error) {
      console.error('Failed to delete category:', error);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    createCategory,
    updateCategory,
    deleteCategory,
    loading,
  };
}
