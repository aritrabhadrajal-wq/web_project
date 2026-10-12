import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { api } from '../services/api';
import { sseClient } from '../services/sse';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  loginAsDemo: (role: UserRole) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('smartpark_token'));
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = async () => {
    try {
      if (!localStorage.getItem('smartpark_token')) {
        setUser(null);
        setIsLoading(false);
        return;
      }
      const res = await api.getProfile();
      if (res.success && res.data) {
        setUser(res.data);
        sseClient.connect(res.data.id);
      }
    } catch {
      localStorage.removeItem('smartpark_token');
      localStorage.removeItem('smartpark_user');
      setUser(null);
      setToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshProfile();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login({ email, password: pass });
    if (res.success && res.data) {
      localStorage.setItem('smartpark_token', res.data.token);
      localStorage.setItem('smartpark_user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
      sseClient.connect(res.data.user.id);
    }
  };

  const register = async (data: any) => {
    const res = await api.register(data);
    if (res.success && res.data) {
      localStorage.setItem('smartpark_token', res.data.token);
      localStorage.setItem('smartpark_user', JSON.stringify(res.data.user));
      setToken(res.data.token);
      setUser(res.data.user);
      sseClient.connect(res.data.user.id);
    }
  };

  const logout = () => {
    localStorage.removeItem('smartpark_token');
    localStorage.removeItem('smartpark_user');
    setUser(null);
    setToken(null);
    sseClient.disconnect();
  };

  const loginAsDemo = async (role: UserRole) => {
    let email = 'driver@smartpark.com';
    if (role === 'PARKING_OWNER') email = 'owner@smartpark.com';
    if (role === 'CARETAKER') email = 'caretaker@smartpark.com';
    if (role === 'ADMIN') email = 'admin@smartpark.com';

    await login(email, 'SmartPark@2026');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        loginAsDemo,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
