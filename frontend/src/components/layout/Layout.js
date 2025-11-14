import React from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Layout.css';

const Layout = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
  };

  if (!isAuthenticated) {
    return <Outlet />;
  }

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="nav-container">
          <Link to="/dashboard" className="nav-brand">
            Insurance Claims Portal
          </Link>

          <div className="nav-links">
            <Link to="/dashboard" className="nav-link">
              Dashboard
            </Link>
            <Link to="/fnol" className="nav-link">
              New Claim
            </Link>
            <div className="nav-user">
              <span className="user-name">{user?.signInDetails?.loginId || 'User'}</span>
              <button onClick={handleLogout} className="btn-logout">
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="footer">
        <div className="footer-container">
          <p>&copy; 2024 Insurance Claims Portal. All rights reserved.</p>
          <p>Powered by AWS Serverless Architecture</p>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
