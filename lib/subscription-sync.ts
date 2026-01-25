/**
 * Subscription Sync - RevenueCat と Supabase の同期
 * 
 * 購入データをSupabaseに保存して、
 * - 購入履歴の管理
 * - サーバーサイドでのプレミアム状態確認
 * - 分析・統計
 * を可能にします。
 */

import { CustomerInfo } from 'react-native-purchases';
import Purchases from 'react-native-purchases';
import { supabase } from './supabase';
import { ENTITLEMENT_ID } from './revenue-cat';
import {
  ProductType,
  StoreType,
  PurchaseEventType,
  UserSubscriptionInsert,
  PurchaseHistoryInsert,
} from '@/types/database';

/**
 * RevenueCatのapp_user_idを取得
 */
export async function getRevenueCatUserId(): Promise<string> {
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo.originalAppUserId;
  } catch (error) {
    console.error('[SubscriptionSync] Error getting user ID:', error);
    throw error;
  }
}

/**
 * 商品タイプを判定
 */
function getProductType(productId: string): ProductType {
  if (productId.includes('monthly')) return 'monthly';
  if (productId.includes('yearly') || productId.includes('annual')) return 'yearly';
  if (productId.includes('lifetime')) return 'lifetime';
  return 'monthly'; // デフォルト
}

/**
 * ストアタイプを判定
 */
function getStoreType(store: string): StoreType {
  if (store.toLowerCase().includes('play')) return 'play_store';
  return 'app_store';
}

/**
 * サブスクリプション状態をSupabaseに同期
 */
export async function syncSubscriptionToSupabase(
  customerInfo: CustomerInfo
): Promise<void> {
  try {
    const appUserId = customerInfo.originalAppUserId;
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
    const entitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];
    
    // アクティブなサブスクリプション情報を取得
    let productType: ProductType | null = null;
    let expiresAt: string | null = null;
    let purchasedAt: string | null = null;
    let store: StoreType | null = null;

    if (entitlement) {
      productType = getProductType(entitlement.productIdentifier);
      expiresAt = entitlement.expirationDate || null;
      purchasedAt = entitlement.originalPurchaseDate || null;
      store = entitlement.store ? getStoreType(entitlement.store) : null;
    }

    const subscriptionData: UserSubscriptionInsert = {
      revenuecat_app_user_id: appUserId,
      auth_user_id: null, // 認証機能追加時に設定
      is_pro: isPro,
      product_type: productType,
      entitlement_id: isPro ? ENTITLEMENT_ID : null,
      expires_at: expiresAt,
      purchased_at: purchasedAt,
      store: store,
      revenuecat_customer_id: customerInfo.originalAppUserId,
    };

    // Upsert（存在すれば更新、なければ挿入）
    const { error } = await supabase
      .from('user_subscription')
      .upsert(subscriptionData, {
        onConflict: 'revenuecat_app_user_id',
      });

    if (error) {
      console.error('[SubscriptionSync] Error syncing subscription:', error);
      throw error;
    }

    console.log('[SubscriptionSync] Subscription synced successfully');
  } catch (error) {
    console.error('[SubscriptionSync] Sync error:', error);
    // エラーが発生しても購入自体は成功しているので、エラーは投げない
  }
}

/**
 * 購入履歴をSupabaseに保存
 */
export async function recordPurchaseHistory(
  customerInfo: CustomerInfo,
  eventType: PurchaseEventType,
  productId?: string
): Promise<void> {
  try {
    const appUserId = customerInfo.originalAppUserId;
    const entitlement = customerInfo.entitlements.active[ENTITLEMENT_ID];
    
    // 商品IDを決定
    const finalProductId = productId || entitlement?.productIdentifier || 'unknown';
    const productType = getProductType(finalProductId);
    const store = entitlement?.store ? getStoreType(entitlement.store) : null;

    const historyData: PurchaseHistoryInsert = {
      revenuecat_app_user_id: appUserId,
      product_type: productType,
      event_type: eventType,
      price: null, // RevenueCat SDKからは取得できない
      currency: null,
      purchased_at: new Date().toISOString(),
      store: store,
      raw_data: {
        product_identifier: finalProductId,
        entitlement_id: ENTITLEMENT_ID,
        original_app_user_id: customerInfo.originalAppUserId,
        event_type: eventType,
      },
    };

    const { error } = await supabase
      .from('purchase_history')
      .insert(historyData);

    if (error) {
      console.error('[SubscriptionSync] Error recording purchase:', error);
      throw error;
    }

    console.log('[SubscriptionSync] Purchase recorded:', eventType);
  } catch (error) {
    console.error('[SubscriptionSync] Record error:', error);
    // エラーが発生しても購入自体は成功しているので、エラーは投げない
  }
}

/**
 * 購入完了時の処理
 * - サブスクリプション状態を同期
 * - 購入履歴を記録
 */
export async function onPurchaseCompleted(
  customerInfo: CustomerInfo,
  productId?: string
): Promise<void> {
  await Promise.all([
    syncSubscriptionToSupabase(customerInfo),
    recordPurchaseHistory(customerInfo, 'initial_purchase', productId),
  ]);
}

/**
 * 購入復元時の処理
 */
export async function onRestoreCompleted(
  customerInfo: CustomerInfo
): Promise<void> {
  await syncSubscriptionToSupabase(customerInfo);
}

/**
 * Supabaseからサブスクリプション状態を取得
 * （サーバーサイドで確認したい場合用）
 */
export async function getSubscriptionFromSupabase(
  appUserId: string
): Promise<{ isPro: boolean; productType: ProductType | null } | null> {
  try {
    const { data, error } = await supabase
      .from('user_subscription')
      .select('is_pro, product_type')
      .eq('revenuecat_app_user_id', appUserId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // レコードが見つからない
        return null;
      }
      throw error;
    }

    return {
      isPro: data.is_pro,
      productType: data.product_type as ProductType | null,
    };
  } catch (error) {
    console.error('[SubscriptionSync] Error getting subscription:', error);
    return null;
  }
}

/**
 * 購入履歴を取得
 */
export async function getPurchaseHistory(
  appUserId: string,
  limit: number = 10
): Promise<PurchaseHistoryInsert[]> {
  try {
    const { data, error } = await supabase
      .from('purchase_history')
      .select('*')
      .eq('revenuecat_app_user_id', appUserId)
      .order('purchased_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('[SubscriptionSync] Error getting history:', error);
    return [];
  }
}
