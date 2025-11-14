import React, { createContext, useContext, useState, useEffect } from 'react';
import { getCurrentUser, signIn, signOut, signUp, fetchAuthSession } from 'aws-amplify/auth';

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [userGroups, setUserGroups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const currentUser = await getCurrentUser();

      // Fetch user groups from JWT token
      const session = await fetchAuthSession();
      const groups = session.tokens?.accessToken?.payload['cognito:groups'] || [];

      setUser(currentUser);
      setUserGroups(groups);

      console.log('[Auth] User groups:', groups);
    } catch (error) {
      setUser(null);
      setUserGroups([]);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const { isSignedIn, nextStep } = await signIn({ username: email, password });

      if (isSignedIn) {
        await checkUser();
        return { success: true };
      }

      return { success: false, nextStep };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  const register = async (email, password, name) => {
    try {
      const { isSignUpComplete, userId, nextStep } = await signUp({
        username: email,
        password,
        options: {
          userAttributes: {
            email,
            name,
          },
        },
      });

      return { success: true, userId, nextStep };
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await signOut();
      setUser(null);
      window.location.href = '/';
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const isAdjuster = () => userGroups.includes('Adjusters');
  const isClaimant = () => userGroups.includes('Claimants');

  const value = {
    user,
    userGroups,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user,
    isAdjuster,
    isClaimant,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
