/**
 * 認証コンテキスト
 * バックアップ機能を使用する場合のみオプションで認証
 * 通常のアプリ利用には認証不要
 */
import React, { createContext, useContext, useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { Session, User, AuthError } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextType {
  // 認証状態
  session: Session | null;
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  
  // 認証操作
  signInWithEmail: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUpWithEmail: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: AuthError | null }>;
  
  // 認証プロンプト
  promptSignIn: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSignInModal, setShowSignInModal] = useState(false);

  // 認証済みかどうか
  const isAuthenticated = !!session && !!user && !user.is_anonymous;

  // メールでサインイン
  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (!error && data.session) {
        setSession(data.session);
        setUser(data.user);
      }
      
      return { error };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // メールでサインアップ
  const signUpWithEmail = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      
      if (!error && data.session) {
        setSession(data.session);
        setUser(data.user);
      }
      
      return { error };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // サインアウト
  const signOut = useCallback(async () => {
    setIsLoading(true);
    try {
      await supabase.auth.signOut();
      setSession(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // パスワードリセット
  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    return { error };
  }, []);

  // 認証プロンプト（バックアップ時に呼び出し）
  const promptSignIn = useCallback(() => {
    Alert.alert(
      'アカウント登録',
      'クラウドバックアップを使用するにはアカウント登録が必要です。設定画面からアカウントを作成してください。',
      [{ text: 'OK' }]
    );
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isAuthenticated,
        isLoading,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        resetPassword,
        promptSignIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
