import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { claimsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import './Dashboard.css';

const ClaimantDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    fetchClaims();
  }, []);

  const fetchClaims = async () => {
    try {
      setLoading(true);
      const response = await claimsApi.getClaims();
      setClaims(response.data.claims || []);
    } catch (err) {
      setError('Failed to load claims');
      console.error('Error fetching claims:', err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      SUBMITTED: '#1976d2',
      UNDER_REVIEW: '#f57c00',
      APPROVED: '#388e3c',
      DENIED: '#d32f2f',
      ADDITIONAL_INFO_REQUIRED: '#f57f17',
      SETTLED: '#4caf50',
    };
    return colors[status] || '#999';
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div>
          <h1>My Claims</h1>
          <p>View and manage your insurance claims</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/fnol')}>
          Submit New Claim
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Loading claims...</div>
      ) : claims.length === 0 ? (
        <div className="empty-state">
          <h3>No Claims Found</h3>
          <p>You haven't submitted any claims yet.</p>
          <button className="btn-primary" onClick={() => navigate('/fnol')}>
            Submit Your First Claim
          </button>
        </div>
      ) : (
        <div className="claims-grid">
          {claims.map((claim) => (
            <div key={claim.claimId} className="claim-card">
              <div className="claim-card-header">
                <div>
                  <div className="claim-id">Claim #{claim.claimId.substring(0, 8)}</div>
                  <div className="claim-policy">Policy: {claim.policyNumber}</div>
                </div>
                <span
                  className="status-badge"
                  style={{ backgroundColor: `${getStatusColor(claim.status)}20`, color: getStatusColor(claim.status) }}
                >
                  {claim.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="claim-details">
                <div className="claim-detail-row">
                  <span className="label">Deceased:</span>
                  <span className="value">
                    {claim.deceasedInfo.firstName} {claim.deceasedInfo.lastName}
                  </span>
                </div>
                <div className="claim-detail-row">
                  <span className="label">Date of Death:</span>
                  <span className="value">{formatDate(claim.deceasedInfo.dateOfDeath)}</span>
                </div>
                <div className="claim-detail-row">
                  <span className="label">Submitted:</span>
                  <span className="value">{formatDate(claim.submittedAt)}</span>
                </div>
                {claim.assignedTo && (
                  <div className="claim-detail-row">
                    <span className="label">Assigned Adjuster:</span>
                    <span className="value">Yes</span>
                  </div>
                )}
              </div>

              <div className="claim-actions">
                <button className="btn-view" onClick={() => navigate(`/claims/${claim.claimId}`)}>
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClaimantDashboard;
