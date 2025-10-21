import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { AdminUser } from '../types';
import bcrypt from 'bcryptjs';

interface AuthContextType {
  admin: AdminUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  checkSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  const checkSession = async (): Promise<boolean> => {
    const sessionToken = localStorage.getItem('session_token');
    if (!sessionToken) {
      setLoading(false);
      return false;
    }

    try {
      const { data: session, error } = await supabase
        .from('admin_sessions')
        .select('*, admin_users(*)')
        .eq('session_token', sessionToken)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (error || !session) {
        localStorage.removeItem('session_token');
        setAdmin(null);
        setLoading(false);
        return false;
      }

      setAdmin(session.admin_users as AdminUser);
      setLoading(false);
      return true;
    } catch (error) {
      console.error('Session check error:', error);
      localStorage.removeItem('session_token');
      setAdmin(null);
      setLoading(false);
      return false;
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const { data: user, error: userError } = await supabase
        .from('admin_users')
        .select('*')
        .eq('email', email)
        .maybeSingle();

      if (userError || !user) {
        return { success: false, error: 'Invalid email or password' };
      }

      if (!user.is_active) {
        return { success: false, error: 'Account is inactive' };
      }

      if (user.locked_until && new Date(user.locked_until) > new Date()) {
        return { success: false, error: 'Account is locked. Try again later.' };
      }

      const passwordMatch = await bcrypt.compare(password, user.password_hash);

      if (!passwordMatch) {
        const newAttempts = user.failed_login_attempts + 1;
        const updates: any = { failed_login_attempts: newAttempts };

        if (newAttempts >= 5) {
          const lockUntil = new Date();
          lockUntil.setMinutes(lockUntil.getMinutes() + 15);
          updates.locked_until = lockUntil.toISOString();
        }

        await supabase
          .from('admin_users')
          .update(updates)
          .eq('id', user.id);

        return { success: false, error: 'Invalid email or password' };
      }

      await supabase
        .from('admin_users')
        .update({ failed_login_attempts: 0, locked_until: null })
        .eq('id', user.id);

      const sessionToken = crypto.randomUUID();
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      const { error: sessionError } = await supabase
        .from('admin_sessions')
        .insert({
          admin_id: user.id,
          session_token: sessionToken,
          expires_at: expiresAt.toISOString()
        });

      if (sessionError) {
        return { success: false, error: 'Failed to create session' };
      }

      localStorage.setItem('session_token', sessionToken);
      setAdmin(user as AdminUser);
      return { success: true };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed. Please try again.' };
    }
  };

  const logout = async () => {
    const sessionToken = localStorage.getItem('session_token');
    if (sessionToken) {
      await supabase
        .from('admin_sessions')
        .delete()
        .eq('session_token', sessionToken);
    }
    localStorage.removeItem('session_token');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
};
