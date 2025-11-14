import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { claimsApi } from '../../services/api';
import './Dashboard.css';

const AdjusterDashboard = () => {
  const [claims, setClaims] = useState([]);
  const [filteredClaims, setFilteredClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [stats, setStats] = useState({
    total: 0,
    submitted: 0,
    underReview: 0,
    approved: 0,
    denied: 0,
  });

  const navigate = useNavigate();

  useEffect(() => {
    fetchClaims();
  }, []);

  useEffect(() => {
    filterClaims();
    calculateStats();
  }, [claims, statusFilter]);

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

  const filterClaims = () => {
    if (statusFilter === 'ALL') {
      setFilteredClaims(claims);
    } else {
      setFilteredClaims(claims.filter((claim) => claim.status === statusFilter));
    }
  };

  const calculateStats = () => {
    setStats({
      total: claims.length,
      submitted: claims.filter((c) => c.status === 'SUBMITTED').length,
      underReview: claims.filter((c) => c.status === 'UNDER_REVIEW').length,
      approved: claims.filter((c) => c.status === 'APPROVED').length,
      denied: claims.filter((c) => c.status === 'DENIED').length,
    });
  };

  const handleReviewClaim = async (claimId, decision, notes = '') => {
    try {
      await claimsApi.reviewClaim({
        claimId,
        decision,
        notes,
      });
      fetchClaims(); // Refresh claims
    } catch (err) {
      console.error('Error reviewing claim:', err);
      alert('Failed to review claim');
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
    <div className="dashboard-container adjuster-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Adjuster Dashboard</h1>
          <p>Review and manage insurance claims</p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.total}</div>
          <div className="stat-label">Total Claims</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#1976d2' }}>
            {stats.submitted}
          </div>
          <div className="stat-label">New Submissions</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#f57c00' }}>
            {stats.underReview}
          </div>
          <div className="stat-label">Under Review</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#388e3c' }}>
            {stats.approved}
          </div>
          <div className="stat-label">Approved</div>
        </div>
        <div className="stat-card">
          <div className="stat-value" style={{ color: '#d32f2f' }}>
            {stats.denied}
          </div>
          <div className="stat-label">Denied</div>
        </div>
      </div>

      {/* Filters */}
      <div className="filters-section">
        <label>Filter by Status:</label>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="ALL">All Claims</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="ADDITIONAL_INFO_REQUIRED">Info Required</option>
          <option value="APPROVED">Approved</option>
          <option value="DENIED">Denied</option>
        </select>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Loading claims...</div>
      ) : filteredClaims.length === 0 ? (
        <div className="empty-state">
          <h3>No Claims Found</h3>
          <p>No claims match your current filter.</p>
        </div>
      ) : (
        <div className="claims-table">
          <table>
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Policy Number</th>
                <th>Deceased</th>
                <th>Date of Death</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredClaims.map((claim) => (
                <tr key={claim.claimId}>
                  <td className="claim-id-cell">{claim.claimId.substring(0, 8)}...</td>
                  <td>{claim.policyNumber}</td>
                  <td>
                    {claim.deceasedInfo.firstName} {claim.deceasedInfo.lastName}
                  </td>
                  <td>{formatDate(claim.deceasedInfo.dateOfDeath)}</td>
                  <td>{formatDate(claim.submittedAt)}</td>
                  <td>
                    <span
                      className="status-badge-small"
                      style={{
                        backgroundColor: `${getStatusColor(claim.status)}20`,
                        color: getStatusColor(claim.status),
                      }}
                    >
                      {claim.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td>
                    <div className="action-buttons">
                      <button className="btn-small btn-view" onClick={() => navigate(`/claims/${claim.claimId}`)}>
                        View
                      </button>
                      {claim.status === 'SUBMITTED' && (
                        <button
                          className="btn-small btn-review"
                          onClick={() => navigate(`/claims/${claim.claimId}`)}
                        >
                          Review
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdjusterDashboard;
