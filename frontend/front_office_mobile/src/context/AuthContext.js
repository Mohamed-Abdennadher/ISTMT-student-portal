import React, { createContext, useState, useContext, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [student, setStudent] = useState(null);
  const [registrationStatus, setRegistrationStatus] = useState('not_started');
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Try restoring session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const data = await api.auth.me();
        setUser(data.user);
        setStudent(data.student);
        setRegistrationStatus(data.registrationStatus || 'not_started');
        setIsAuthenticated(true);
      } catch {
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();
  }, []);

  const login = async (email, password) => {
    const data = await api.auth.login(email, password);
    setUser(data.user);
    setStudent(data.student);
    setRegistrationStatus(data.registrationStatus || 'not_started');
    setIsAuthenticated(true);
    return data;
  };

  const logout = async () => {
    await api.auth.logout();
    setUser(null);
    setStudent(null);
    setRegistrationStatus('not_started');
    setIsAuthenticated(false);
  };

  const refreshStatus = async () => {
    try {
      const data = await api.registration.getStatus();
      setRegistrationStatus(data.registrationStatus);
    } catch (e) {
      console.error('Refresh status error:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        student,
        registrationStatus,
        setRegistrationStatus,
        isLoading,
        isAuthenticated,
        login,
        logout,
        refreshStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
