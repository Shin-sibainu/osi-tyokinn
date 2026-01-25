/**
 * Supabase Database Types
 * 推し貯金アプリのデータベース型定義
 */

// ========================================
// Profile（ユーザープロフィール）
// ========================================
export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export type ProfileUpdate = Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at'>>;

// ========================================
// Oshi（推し）
// ========================================
export interface Oshi {
  id: string;
  user_id: string;
  name: string;
  image_url: string | null;
  color: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

export type OshiInsert = Omit<Oshi, 'id' | 'user_id' | 'created_at' | 'updated_at'>;
export type OshiUpdate = Partial<OshiInsert>;

// ========================================
// Goal（貯金目標）
// ========================================
export type GoalStatus = 'active' | 'completed' | 'cancelled';
export type GoalCategory = 'goods' | 'event' | 'travel' | 'other';

// 貯金カテゴリ（配信、歌みた、誕生日など）
export interface SavingCategory {
  id: string;
  label: string;
  icon: string;
  amount: number;
  color: string;
}

export interface Goal {
  id: string;
  user_id: string;
  oshi_id: string | null;
  title: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  category: string;
  status: GoalStatus;
  saving_categories: SavingCategory[] | null;
  created_at: string;
  updated_at: string;
}

export type GoalInsert = Omit<Goal, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'current_amount'>;
export type GoalUpdate = Partial<Omit<GoalInsert, 'oshi_id'>>;

// 推し情報を含む目標
export interface GoalWithOshi extends Goal {
  oshi: Oshi | null;
}

// ========================================
// SavingsRecord（貯金記録）
// ========================================
export interface SavingsRecord {
  id: string;
  user_id: string;
  goal_id: string | null;
  amount: number;
  memo: string | null;
  created_at: string;
}

export type SavingsRecordInsert = Omit<SavingsRecord, 'id' | 'user_id' | 'created_at'>;

// 目標情報を含む貯金記録
export interface SavingsRecordWithGoal extends SavingsRecord {
  goal: Goal | null;
}

// ========================================
// UserSubscription（サブスクリプション状態）
// ========================================
export type ProductType = 'monthly' | 'yearly' | 'lifetime';
export type StoreType = 'app_store' | 'play_store';
export type PurchaseEventType = 'initial_purchase' | 'renewal' | 'cancellation' | 'refund' | 'expiration';

export interface UserSubscription {
  id: string;
  revenuecat_app_user_id: string;
  auth_user_id: string | null;
  is_pro: boolean;
  product_type: ProductType | null;
  entitlement_id: string | null;
  expires_at: string | null;
  purchased_at: string | null;
  store: StoreType | null;
  revenuecat_customer_id: string | null;
  created_at: string;
  updated_at: string;
}

export type UserSubscriptionInsert = Omit<UserSubscription, 'id' | 'created_at' | 'updated_at'>;
export type UserSubscriptionUpdate = Partial<UserSubscriptionInsert>;

// ========================================
// PurchaseHistory（購入履歴）
// ========================================
export interface PurchaseHistory {
  id: string;
  revenuecat_app_user_id: string;
  product_type: ProductType;
  event_type: PurchaseEventType;
  price: number | null;
  currency: string | null;
  purchased_at: string;
  store: StoreType | null;
  raw_data: Record<string, unknown> | null;
  created_at: string;
}

export type PurchaseHistoryInsert = Omit<PurchaseHistory, 'id' | 'created_at'>;

// ========================================
// Database Schema Type
// ========================================
export interface Database {
  public: {
    Tables: {
      oshi: {
        Row: Oshi;
        Insert: OshiInsert;
        Update: OshiUpdate;
      };
      goal: {
        Row: Goal;
        Insert: GoalInsert;
        Update: GoalUpdate;
      };
      savings_record: {
        Row: SavingsRecord;
        Insert: SavingsRecordInsert;
        Update: Partial<SavingsRecordInsert>;
      };
      user_subscription: {
        Row: UserSubscription;
        Insert: UserSubscriptionInsert;
        Update: UserSubscriptionUpdate;
      };
      purchase_history: {
        Row: PurchaseHistory;
        Insert: PurchaseHistoryInsert;
        Update: never;
      };
    };
  };
}

// ========================================
// Utility Types
// ========================================

// カテゴリラベル
export const GOAL_CATEGORY_LABELS: Record<GoalCategory, string> = {
  goods: 'グッズ',
  event: 'イベント',
  travel: '遠征・旅費',
  other: 'その他',
};

// ステータスラベル
export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  active: '進行中',
  completed: '達成',
  cancelled: 'キャンセル',
};

// デフォルトの貯金カテゴリテンプレート
export const DEFAULT_SAVING_CATEGORIES: SavingCategory[] = [
  { id: 'stream', label: '配信', icon: 'videocam', amount: 1000, color: '#22c55e' },
  { id: 'song', label: '歌みた', icon: 'musical-notes', amount: 5000, color: '#eab308' },
  { id: 'birthday', label: '誕生日', icon: 'gift', amount: 10000, color: '#ef4444' },
  { id: 'costume', label: '新衣装', icon: 'shirt', amount: 10000, color: '#a855f7' },
  { id: 'collab', label: 'コラボ配信', icon: 'people', amount: 1000, color: '#06b6d4' },
  { id: 'guest', label: 'ライブゲスト', icon: 'mic', amount: 1000, color: '#eab308' },
  { id: '3dlive', label: '3Dライブ', icon: 'cube', amount: 10000, color: '#22c55e' },
  { id: 'anniversary', label: '周年', icon: 'star', amount: 10000, color: '#a855f7' },
  { id: 'milestone', label: '記念事', icon: 'trophy', amount: 10000, color: '#ef4444' },
];
