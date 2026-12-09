import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const checkAuth = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const loginUser = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    if (data.token) sessionStorage.setItem('appointflow_token', data.token);
    setUser(data.user);
    return data;
  };

  const loginAdmin = async (credentials) => {
    const { data } = await api.post('/auth/admin/login', credentials);
    if (data.token) sessionStorage.setItem('appointflow_token', data.token);
    setUser(data.user);
    return data;
  };

  const registerUser = async (formData) => {
    const isMultipart = formData instanceof FormData;
    const { data } = await api.post('/auth/register', formData, {
      headers: isMultipart ? { 'Content-Type': 'multipart/form-data' } : undefined,
    });
    if (data.token) sessionStorage.setItem('appointflow_token', data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      sessionStorage.removeItem('appointflow_token');
      setUser(null);
    }
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginUser,
        loginAdmin,
        registerUser,
        logout,
        checkAuth,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
