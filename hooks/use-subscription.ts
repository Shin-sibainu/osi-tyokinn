import { useState, useEffect, useCallback } from 'react';
import {
  PurchasesOffering,
  PurchasesPackage,
  CustomerInfo,
} from 'react-native-purchases';
import Purchases from 'react-native-purchases';

import {
  ENTITLEMENT_ID,
  getCustomerInfo,
  getOfferings,
  purchasePackage,
  restorePurchases,
} from '@/lib/revenue-cat';
import {
  onPurchaseCompleted,
  onRestoreCompleted,
  syncSubscriptionToSupabase,
} from '@/lib/subscription-sync';

interface SubscriptionState {
  // Loading states
  isLoading: boolean;
  isRestoring: boolean;
  isPurchasing: boolean;
  
  // Subscription status
  isPro: boolean;
  customerInfo: CustomerInfo | null;
  
  // Products
  offering: PurchasesOffering | null;
  
  // Error
  error: string | null;
}

interface UseSubscriptionReturn extends SubscriptionState {
  // Actions
  purchase: (pkg: PurchasesPackage) => Promise<boolean>;
  restore: () => Promise<boolean>;
  refresh: () => Promise<void>;
  
  // Helpers
  getMonthlyPackage: () => PurchasesPackage | undefined;
  getYearlyPackage: () => PurchasesPackage | undefined;
  getLifetimePackage: () => PurchasesPackage | undefined;
}

/**
 * Hook to manage subscription state and actions
 */
export function useSubscription(): UseSubscriptionReturn {
  const [state, setState] = useState<SubscriptionState>({
    isLoading: true,
    isRestoring: false,
    isPurchasing: false,
    isPro: false,
    customerInfo: null,
    offering: null,
    error: null,
  });

  // Load initial data
  const loadSubscriptionData = useCallback(async () => {
    try {
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      const [customerInfo, offering] = await Promise.all([
        getCustomerInfo(),
        getOfferings(),
      ]);

      // RevenueCat not configured - treat as free user
      if (!customerInfo) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          customerInfo: null,
          offering: null,
          isPro: false,
        }));
        return;
      }

      const isPro = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;

      setState((prev) => ({
        ...prev,
        isLoading: false,
        customerInfo,
        offering,
        isPro,
      }));
    } catch (error) {
      console.error('[useSubscription] Error loading data:', error);
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'データの読み込みに失敗しました',
      }));
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadSubscriptionData();
  }, [loadSubscriptionData]);

  // Listen to customer info updates
  useEffect(() => {
    const customerInfoUpdateListener = async (info: CustomerInfo) => {
      const isPro = info.entitlements.active[ENTITLEMENT_ID] !== undefined;

      // Supabaseにサブスクリプション状態を同期
      try {
        await syncSubscriptionToSupabase(info);
      } catch (error) {
        console.error('[useSubscription] Sync error:', error);
      }

      setState((prev) => ({
        ...prev,
        customerInfo: info,
        isPro,
      }));
    };

    try {
      Purchases.addCustomerInfoUpdateListener(customerInfoUpdateListener);
    } catch (error) {
      // RevenueCat not configured, skip listener
      console.warn('[useSubscription] Could not add listener:', error);
      return;
    }

    return () => {
      try {
        Purchases.removeCustomerInfoUpdateListener(customerInfoUpdateListener);
      } catch (error) {
        // Ignore
      }
    };
  }, []);

  // Purchase a package
  const purchase = useCallback(async (pkg: PurchasesPackage): Promise<boolean> => {
    try {
      setState((prev) => ({ ...prev, isPurchasing: true, error: null }));

      const result = await purchasePackage(pkg);

      // RevenueCat not configured
      if (!result) {
        setState((prev) => ({
          ...prev,
          isPurchasing: false,
          error: '課金機能が利用できません',
        }));
        return false;
      }

      const { customerInfo, isPro } = result;

      // Supabaseに購入データを同期
      if (isPro) {
        await onPurchaseCompleted(customerInfo, pkg.product.identifier);
      }

      setState((prev) => ({
        ...prev,
        isPurchasing: false,
        customerInfo,
        isPro,
      }));

      return isPro;
    } catch (error: any) {
      const isCancelled = error.message === 'CANCELLED';

      setState((prev) => ({
        ...prev,
        isPurchasing: false,
        error: isCancelled ? null : '購入に失敗しました',
      }));

      return false;
    }
  }, []);

  // Restore purchases
  const restore = useCallback(async (): Promise<boolean> => {
    try {
      setState((prev) => ({ ...prev, isRestoring: true, error: null }));

      const result = await restorePurchases();

      // RevenueCat not configured
      if (!result) {
        setState((prev) => ({
          ...prev,
          isRestoring: false,
          error: '課金機能が利用できません',
        }));
        return false;
      }

      const { customerInfo, isPro } = result;

      // Supabaseにサブスクリプション状態を同期
      if (isPro) {
        await onRestoreCompleted(customerInfo);
      }

      setState((prev) => ({
        ...prev,
        isRestoring: false,
        customerInfo,
        isPro,
      }));

      return isPro;
    } catch (error) {
      setState((prev) => ({
        ...prev,
        isRestoring: false,
        error: '購入の復元に失敗しました',
      }));

      return false;
    }
  }, []);

  // Refresh data
  const refresh = useCallback(async (): Promise<void> => {
    await loadSubscriptionData();
  }, [loadSubscriptionData]);

  // Helper to get monthly package
  const getMonthlyPackage = useCallback((): PurchasesPackage | undefined => {
    return state.offering?.availablePackages.find(
      (pkg) => pkg.packageType === 'MONTHLY' || pkg.product.identifier === 'monthly'
    );
  }, [state.offering]);

  // Helper to get yearly package
  const getYearlyPackage = useCallback((): PurchasesPackage | undefined => {
    return state.offering?.availablePackages.find(
      (pkg) => pkg.packageType === 'ANNUAL' || pkg.product.identifier === 'yearly'
    );
  }, [state.offering]);

  // Helper to get lifetime package
  const getLifetimePackage = useCallback((): PurchasesPackage | undefined => {
    return state.offering?.availablePackages.find(
      (pkg) => pkg.packageType === 'LIFETIME' || pkg.product.identifier === 'lifetime'
    );
  }, [state.offering]);

  return {
    ...state,
    purchase,
    restore,
    refresh,
    getMonthlyPackage,
    getYearlyPackage,
    getLifetimePackage,
  };
}

// Singleton to prevent duplicate requests
let customerInfoPromise: Promise<CustomerInfo | null> | null = null;
let cachedIsPro: boolean | null = null;

async function getCustomerInfoSingleton(): Promise<CustomerInfo | null> {
  // If there's already a request in flight, reuse it
  if (customerInfoPromise) {
    return customerInfoPromise;
  }

  customerInfoPromise = getCustomerInfo();

  try {
    const result = await customerInfoPromise;
    return result;
  } finally {
    // Clear the promise after a short delay to allow for batching
    setTimeout(() => {
      customerInfoPromise = null;
    }, 1000);
  }
}

/**
 * Simple hook to check if user is Pro
 * Useful for conditional rendering throughout the app
 */
export function useIsPro(): { isPro: boolean; isLoading: boolean } {
  const [isPro, setIsPro] = useState(cachedIsPro ?? false);
  const [isLoading, setIsLoading] = useState(cachedIsPro === null);

  useEffect(() => {
    // If we already have cached value, skip the API call
    if (cachedIsPro !== null) {
      setIsPro(cachedIsPro);
      setIsLoading(false);
      return;
    }

    const checkPro = async () => {
      try {
        const customerInfo = await getCustomerInfoSingleton();
        // RevenueCat not configured - treat as free user
        if (!customerInfo) {
          cachedIsPro = false;
          setIsPro(false);
          setIsLoading(false);
          return;
        }
        const proStatus = customerInfo.entitlements.active[ENTITLEMENT_ID] !== undefined;
        cachedIsPro = proStatus;
        setIsPro(proStatus);
      } catch (error) {
        console.error('[useIsPro] Error:', error);
        cachedIsPro = false;
        setIsPro(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkPro();

    // Listen for updates (only if RevenueCat is configured)
    const listener = (info: CustomerInfo) => {
      const proStatus = info.entitlements.active[ENTITLEMENT_ID] !== undefined;
      cachedIsPro = proStatus;
      setIsPro(proStatus);
    };

    try {
      Purchases.addCustomerInfoUpdateListener(listener);
    } catch (error) {
      // RevenueCat not configured, skip listener
      console.warn('[useIsPro] Could not add listener:', error);
    }

    return () => {
      try {
        Purchases.removeCustomerInfoUpdateListener(listener);
      } catch (error) {
        // Ignore
      }
    };
  }, []);

  return { isPro, isLoading };
}
