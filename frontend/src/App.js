import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Amplify } from 'aws-amplify';
import { amplifyConfig } from './config';
import { AuthProvider, useAuth } from './context/AuthContext';

// Components
import Layout from './components/layout/Layout';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import ClaimantDashboard from './components/dashboard/ClaimantDashboard';
import AdjusterDashboard from './components/dashboard/AdjusterDashboard';
import FNOLForm from './components/claims/FNOLForm';
import ClaimDetail from './components/claims/ClaimDetail';

import './App.css';

// Configure Amplify
Amplify.configure(amplifyConfig);

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  return isAuthenticated ? children : <Navigate to="/login" />;
};

// Dashboard Router based on user role
const DashboardRouter = () => {
  // For this demo, we'll default to ClaimantDashboard
  // In production, you would check the user's role from Cognito groups
  return <ClaimantDashboard />;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes */}
          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardRouter />} />
            <Route path="/fnol" element={<FNOLForm />} />
            <Route path="/claims/:claimId" element={<ClaimDetail />} />
            <Route path="/adjuster" element={<AdjusterDashboard />} />
          </Route>

          {/* Default Route */}
          <Route path="/" element={<Navigate to="/dashboard" />} />
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
