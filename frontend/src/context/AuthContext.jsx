import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/endpoints';
import { tokenStorage } from '../api/httpClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const hydrate = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const profile = await api.me();
      setUser(profile);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const login = async (credentials) => {
    const res = await api.login(credentials);
    tokenStorage.setTokens({
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    });
    const profile = res.user || (await api.me());
    setUser(profile);
    return profile;
  };

  const register = async (payload) => {
    const res = await api.register(payload);
    tokenStorage.setTokens({
      accessToken: res.accessToken,
      refreshToken: res.refreshToken,
    });
    const profile = res.user || (await api.me());
    setUser(profile);
    return profile;
  };

  const logout = () => {
    tokenStorage.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'ADMIN',
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
