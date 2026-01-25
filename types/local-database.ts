/**
 * ローカルストレージ用の型定義
 * AsyncStorageで管理するデータの型
 */

// ========================================
// Oshi（推し）
// ========================================
export interface LocalOshi {
  id: string;
  name: string;
  image_url: string | null; // ローカルファイルパス or base64
  color: string;
  category: string | null;
  created_at: string;
  updated_at: string;
}

export type LocalOshiInsert = Omit<LocalOshi, 'id' | 'created_at' | 'updated_at'>;
export type LocalOshiUpdate = Partial<LocalOshiInsert>;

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

export interface LocalGoal {
  id: string;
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

export type LocalGoalInsert = Omit<LocalGoal, 'id' | 'created_at' | 'updated_at' | 'current_amount'>;
export type LocalGoalUpdate = Partial<Omit<LocalGoalInsert, 'oshi_id'>>;

// 推し情報を含む目標
export interface LocalGoalWithOshi extends LocalGoal {
  oshi: LocalOshi | null;
}

// ========================================
// SavingsRecord（貯金記録）
// ========================================
export interface LocalSavingsRecord {
  id: string;
  goal_id: string | null;
  amount: number;
  memo: string | null;
  category_id: string | null; // 貯金カテゴリID（配信、歌みたなど）
  created_at: string;
}

export type LocalSavingsRecordInsert = Omit<LocalSavingsRecord, 'id' | 'created_at'>;

// 目標情報を含む貯金記録
export interface LocalSavingsRecordWithGoal extends LocalSavingsRecord {
  goal: LocalGoal | null;
}

// ========================================
// App Settings（アプリ設定）
// ========================================
export interface LocalAppSettings {
  theme: 'light' | 'dark' | 'system';
  hasCompletedOnboarding: boolean;
  lastBackupAt: string | null;
  // 将来の拡張用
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
];

// カスタムカテゴリ（ユーザーが作成したもの）
export interface CustomSavingCategory extends SavingCategory {
  isCustom: true;
  created_at: string;
  updated_at: string;
}

// ========================================
// Storage Keys
// ========================================
export const STORAGE_KEYS = {
  OSHIS: '@oshi_chokin_oshis',
  GOALS: '@oshi_chokin_goals',
  SAVINGS_RECORDS: '@oshi_chokin_savings_records',
  APP_SETTINGS: '@oshi_chokin_settings',
  CUSTOM_CATEGORIES: '@oshi_chokin_custom_categories',
} as const;

// ========================================
// アイコン選択肢（カテゴリ別）
// ========================================
export const ICON_CATEGORIES = [
  {
    label: '推し活',
    icons: [
      'heart', 'star', 'sparkles', 'ribbon', 'trophy', 'diamond',
      'flower', 'rose', 'happy', 'sad', 'thumbs-up', 'flame',
    ],
  },
  {
    label: 'エンタメ',
    icons: [
      'musical-notes', 'mic', 'videocam', 'film', 'tv', 'radio',
      'headset', 'disc', 'play-circle', 'volume-high', 'guitar', 'musical-note',
    ],
  },
  {
    label: 'イベント',
    icons: [
      'ticket', 'calendar', 'megaphone', 'camera', 'people', 'person',
      'flag', 'location', 'map', 'compass', 'time', 'alarm',
    ],
  },
  {
    label: 'グッズ・買い物',
    icons: [
      'gift', 'shirt', 'bag', 'cart', 'pricetag', 'card',
      'cube', 'albums', 'images', 'book', 'newspaper', 'reader',
    ],
  },
  {
    label: 'お金',
    icons: [
      'wallet', 'cash', 'card', 'logo-yen', 'trending-up', 'stats-chart',
      'pie-chart', 'calculator', 'receipt', 'barcode', 'qr-code', 'analytics',
    ],
  },
  {
    label: '移動・旅行',
    icons: [
      'airplane', 'train', 'bus', 'car', 'bicycle', 'boat',
      'earth', 'globe', 'bed', 'home', 'business', 'storefront',
    ],
  },
  {
    label: '食事',
    icons: [
      'cafe', 'restaurant', 'pizza', 'fast-food', 'beer', 'wine',
      'ice-cream', 'nutrition', 'leaf', 'water', 'fish', 'egg',
    ],
  },
  {
    label: 'その他',
    icons: [
      'bulb', 'game-controller', 'fitness', 'football', 'basketball', 'tennisball',
      'paw', 'moon', 'sunny', 'cloud', 'rainy', 'snow',
    ],
  },
] as const;

// フラットなアイコンリスト（後方互換性のため）
export const AVAILABLE_ICONS = ICON_CATEGORIES.flatMap(cat => cat.icons);

// カラー選択肢
export const AVAILABLE_COLORS = [
  '#FF4D8D', // プライマリピンク
  '#ef4444', // レッド
  '#f97316', // オレンジ
  '#eab308', // イエロー
  '#22c55e', // グリーン
  '#06b6d4', // シアン
  '#3b82f6', // ブルー
  '#6366f1', // インディゴ
  '#a855f7', // パープル
  '#ec4899', // ピンク
] as const;
