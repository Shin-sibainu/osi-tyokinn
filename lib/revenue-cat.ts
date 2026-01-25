import Purchases, {
  PurchasesOffering,
  PurchasesPackage,
  CustomerInfo,
  LOG_LEVEL,
} from 'react-native-purchases';
import { Platform } from 'react-native';

// RevenueCat API Keys from environment variables
const API_KEYS = {
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY || '',
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY || '',
};

// Entitlement ID from RevenueCat dashboard
export const ENTITLEMENT_ID = 'oshi-tyokin Pro';

// Product identifiers (must match App Store Connect / Google Play Console)
export const PRODUCT_IDS = {
  monthly: 'monthly',
  yearly: 'yearly',
  lifetime: 'lifetime',
} as const;

export type ProductId = keyof typeof PRODUCT_IDS;

/**
 * Initialize RevenueCat SDK
 * Call this once when the app starts (e.g., in _layout.tsx)
 */
export async function initializeRevenueCat(): Promise<void> {
  try {
    // Enable debug logs in development
    if (__DEV__) {
      Purchases.setLogLevel(LOG_LEVEL.DEBUG);
    }

    const apiKey = Platform.OS === 'ios' ? API_KEYS.ios : API_KEYS.android;

    // Skip initialization if API key is not set
    if (!apiKey) {
      console.warn('[RevenueCat] API key not set, skipping initialization');
      return;
    }

    await Purchases.configure({
      apiKey,
      // Optional: Set app user ID for cross-platform sync
      // appUserID: 'your-user-id',
    });

    if (__DEV__) console.log('[RevenueCat] Initialized successfully');
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Initialization error:', error);
    throw error;
  }
}

/**
 * Check if RevenueCat is configured
 */
function isRevenueCatConfigured(): boolean {
  const apiKey = Platform.OS === 'ios' ? API_KEYS.ios : API_KEYS.android;
  return !!apiKey;
}

/**
 * Get current customer info including active subscriptions
 */
export async function getCustomerInfo(): Promise<CustomerInfo | null> {
  if (!isRevenueCatConfigured()) {
    console.warn('[RevenueCat] Not configured, returning null');
    return null;
  }
  try {
    const customerInfo = await Purchases.getCustomerInfo();
    return customerInfo;
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Error getting customer info:', error);
    throw error;
  }
}

/**
 * Check if user has active "oshi-tyokin Pro" entitlement
 */
export async function checkProEntitlement(): Promise<boolean> {
  if (!isRevenueCatConfigured()) {
    return false;
  }
  try {
    const customerInfo = await getCustomerInfo();
    if (!customerInfo) return false;
    return customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Error checking entitlement:', error);
    return false;
  }
}

/**
 * Get available offerings (products) from RevenueCat
 */
export async function getOfferings(): Promise<PurchasesOffering | null> {
  if (!isRevenueCatConfigured()) {
    console.warn('[RevenueCat] Not configured, returning null');
    return null;
  }
  try {
    const offerings = await Purchases.getOfferings();

    if (offerings.current !== null) {
      return offerings.current;
    }

    if (__DEV__) console.warn('[RevenueCat] No current offering available');
    return null;
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Error getting offerings:', error);
    throw error;
  }
}

/**
 * Purchase a specific package
 */
export async function purchasePackage(
  pkg: PurchasesPackage
): Promise<{ customerInfo: CustomerInfo; isPro: boolean } | null> {
  if (!isRevenueCatConfigured()) {
    console.warn('[RevenueCat] Not configured, cannot purchase');
    return null;
  }
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;

    if (__DEV__) console.log('[RevenueCat] Purchase successful, isPro:', isPro);
    return { customerInfo, isPro };
  } catch (error: any) {
    // Check if user cancelled the purchase
    if (error.userCancelled) {
      if (__DEV__) console.log('[RevenueCat] User cancelled purchase');
      throw new Error('CANCELLED');
    }

    if (__DEV__) console.error('[RevenueCat] Purchase error:', error);
    throw error;
  }
}

/**
 * Restore previous purchases
 */
export async function restorePurchases(): Promise<{
  customerInfo: CustomerInfo;
  isPro: boolean;
} | null> {
  if (!isRevenueCatConfigured()) {
    console.warn('[RevenueCat] Not configured, cannot restore');
    return null;
  }
  try {
    const customerInfo = await Purchases.restorePurchases();
    const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;

    if (__DEV__) console.log('[RevenueCat] Restore successful, isPro:', isPro);
    return { customerInfo, isPro };
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Restore error:', error);
    throw error;
  }
}

/**
 * Login user with custom ID (for cross-device sync)
 */
export async function loginUser(userId: string): Promise<CustomerInfo | null> {
  if (!isRevenueCatConfigured()) {
    console.warn('[RevenueCat] Not configured, cannot login');
    return null;
  }
  try {
    const { customerInfo } = await Purchases.logIn(userId);
    if (__DEV__) console.log('[RevenueCat] User logged in:', userId);
    return customerInfo;
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Login error:', error);
    throw error;
  }
}

/**
 * Logout current user
 */
export async function logoutUser(): Promise<CustomerInfo | null> {
  if (!isRevenueCatConfigured()) {
    console.warn('[RevenueCat] Not configured, cannot logout');
    return null;
  }
  try {
    const customerInfo = await Purchases.logOut();
    if (__DEV__) console.log('[RevenueCat] User logged out');
    return customerInfo;
  } catch (error) {
    if (__DEV__) console.error('[RevenueCat] Logout error:', error);
    throw error;
  }
}

/**
 * Get formatted price string for a package
 */
export function getPackagePrice(pkg: PurchasesPackage): string {
  return pkg.product.priceString;
}

/**
 * Get package by product ID from an offering
 */
export function getPackageByProductId(
  offering: PurchasesOffering,
  productId: ProductId
): PurchasesPackage | undefined {
  return offering.availablePackages.find(
    (pkg) => pkg.product.identifier === PRODUCT_IDS[productId]
  );
}

/**
 * Format subscription period for display
 */
export function formatSubscriptionPeriod(pkg: PurchasesPackage): string {
  const identifier = pkg.product.identifier;
  
  switch (identifier) {
    case PRODUCT_IDS.monthly:
      return '月額';
    case PRODUCT_IDS.yearly:
      return '年額';
    case PRODUCT_IDS.lifetime:
      return '買い切り';
    default:
      return '';
  }
}
