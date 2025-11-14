import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { claimsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import './Claims.css';

const ClaimDetail = () => {
  const { claimId } = useParams();
  const navigate = useNavigate();
  const { isAdjuster } = useAuth();
  const [claim, setClaim] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Review form state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewData, setReviewData] = useState({
    decision: '',
    notes: '',
    approvedAmount: '',
  });

  useEffect(() => {
    fetchClaimDetail();
  }, [claimId]);

  const fetchClaimDetail = async () => {
    try {
      setLoading(true);
      const response = await claimsApi.getClaimById(claimId);
      setClaim(response.data);
    } catch (err) {
      setError('Failed to load claim details');
      console.error('Error fetching claim:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      // Validate
      if (!reviewData.decision) {
        setError('Please select a decision');
        setSubmitting(false);
        return;
      }

      if (reviewData.decision === 'APPROVE' && !reviewData.approvedAmount) {
        setError('Please enter an approved amount');
        setSubmitting(false);
        return;
      }

      const payload = {
        claimId,
        decision: reviewData.decision,
        notes: reviewData.notes,
      };

      if (reviewData.decision === 'APPROVE') {
        payload.approvedAmount = parseFloat(reviewData.approvedAmount);
      }

      await claimsApi.reviewClaim(payload);

      // Refresh claim details
      await fetchClaimDetail();
      setShowReviewForm(false);
      setReviewData({ decision: '', notes: '', approvedAmount: '' });
    } catch (err) {
      console.error('Error submitting review:', err);
      setError(err.response?.data?.message || 'Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="claim-detail-container">
        <div className="loading">Loading claim details...</div>
      </div>
    );
  }

  if (error || !claim) {
    return (
      <div className="claim-detail-container">
        <div className="error-message">{error || 'Claim not found'}</div>
        <button className="btn-primary" onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="claim-detail-container">
      <button className="btn-secondary" onClick={() => navigate(-1)} style={{ marginBottom: '20px' }}>
        ← Back
      </button>

      <div className="claim-detail-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <h1>Claim Details</h1>
            <p style={{ color: '#666', marginTop: '5px' }}>Claim ID: {claim.claimId}</p>
          </div>
          <span className={`status-badge status-${claim.status}`}>{claim.status.replace(/_/g, ' ')}</span>
        </div>

        <div className="info-grid">
          <div className="info-item">
            <div className="info-label">Policy Number</div>
            <div className="info-value">{claim.policyNumber}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Submitted</div>
            <div className="info-value">{formatDate(claim.submittedAt)}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Last Updated</div>
            <div className="info-value">{formatDate(claim.updatedAt)}</div>
          </div>
          {claim.approvedAmount && (
            <div className="info-item">
              <div className="info-label">Approved Amount</div>
              <div className="info-value" style={{ color: '#388e3c' }}>
                ${claim.approvedAmount.toLocaleString()}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="claim-section">
        <h3>Deceased Information</h3>
        <div className="info-grid">
          <div className="info-item">
            <div className="info-label">Name</div>
            <div className="info-value">
              {claim.deceasedInfo.firstName} {claim.deceasedInfo.lastName}
            </div>
          </div>
          <div className="info-item">
            <div className="info-label">Date of Birth</div>
            <div className="info-value">{formatDate(claim.deceasedInfo.dateOfBirth)}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Date of Death</div>
            <div className="info-value">{formatDate(claim.deceasedInfo.dateOfDeath)}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Cause of Death</div>
            <div className="info-value">{claim.deceasedInfo.causeOfDeath}</div>
          </div>
          <div className="info-item">
            <div className="info-label">Place of Death</div>
            <div className="info-value">{claim.deceasedInfo.placeOfDeath}</div>
          </div>
        </div>
      </div>

      <div className="claim-section">
        <h3>Relationship</h3>
        <div className="info-item">
          <div className="info-label">Relationship to Deceased</div>
          <div className="info-value">{claim.relationshipToDeceased}</div>
        </div>
      </div>

      {claim.description && (
        <div className="claim-section">
          <h3>Additional Information</h3>
          <p style={{ color: '#333', lineHeight: '1.6' }}>{claim.description}</p>
        </div>
      )}

      {claim.documents && claim.documents.length > 0 && (
        <div className="claim-section">
          <h3>Documents ({claim.documents.length})</h3>
          <div className="documents-list">
            {claim.documents.map((doc, index) => (
              <div key={index} className="document-item">
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '500', color: '#333' }}>{doc.fileName}</div>
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    Uploaded {formatDateTime(doc.uploadedAt)} by {doc.uploadedBy}
                  </div>
                  {doc.fileSize && (
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      Size: {(doc.fileSize / 1024).toFixed(2)} KB
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <span className="document-category" style={{ padding: '4px 8px', backgroundColor: '#e3f2fd', color: '#1976d2', borderRadius: '4px', fontSize: '11px' }}>
                    {doc.category.replace(/_/g, ' ')}
                  </span>
                  <button
                    className="btn-secondary"
                    style={{ padding: '4px 12px', fontSize: '12px' }}
                    onClick={() => window.open(`#`, '_blank')}
                    title="Download functionality requires S3 presigned URLs"
                  >
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Adjuster Review Section */}
      {isAdjuster() && claim.status === 'SUBMITTED' && !claim.review && (
        <div className="claim-section" style={{ backgroundColor: '#f8f9fa', border: '2px solid #4CAF50' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0 }}>Review Claim</h3>
            {!showReviewForm && (
              <button
                className="btn-primary"
                onClick={() => setShowReviewForm(true)}
                style={{ padding: '8px 20px' }}
              >
                Start Review
              </button>
            )}
          </div>

          {showReviewForm && (
            <form onSubmit={handleReviewSubmit}>
              {error && <div className="error-message" style={{ marginBottom: '15px' }}>{error}</div>}

              <div style={{ marginBottom: '20px' }}>
                <label className="form-label">Decision *</label>
                <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                  <button
                    type="button"
                    className={reviewData.decision === 'APPROVE' ? 'btn-primary' : 'btn-secondary'}
                    onClick={() => setReviewData({ ...reviewData, decision: 'APPROVE' })}
                    style={{ flex: 1 }}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className={reviewData.decision === 'DENY' ? 'btn-primary' : 'btn-secondary'}
                    onClick={() => setReviewData({ ...reviewData, decision: 'DENY' })}
                    style={{ flex: 1 }}
                  >
                    Deny
                  </button>
                  <button
                    type="button"
                    className={reviewData.decision === 'REQUEST_INFO' ? 'btn-primary' : 'btn-secondary'}
                    onClick={() => setReviewData({ ...reviewData, decision: 'REQUEST_INFO' })}
                    style={{ flex: 1 }}
                  >
                    Request Info
                  </button>
                </div>
              </div>

              {reviewData.decision === 'APPROVE' && (
                <div className="form-group">
                  <label className="form-label">Approved Amount *</label>
                  <input
                    type="number"
                    className="form-input"
                    value={reviewData.approvedAmount}
                    onChange={(e) => setReviewData({ ...reviewData, approvedAmount: e.target.value })}
                    placeholder="Enter approved amount"
                    min="0"
                    step="0.01"
                    required
                  />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Review Notes</label>
                <textarea
                  className="form-input"
                  value={reviewData.notes}
                  onChange={(e) => setReviewData({ ...reviewData, notes: e.target.value })}
                  placeholder="Add any notes about your decision..."
                  rows="4"
                />
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={submitting || !reviewData.decision}
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowReviewForm(false);
                    setReviewData({ decision: '', notes: '', approvedAmount: '' });
                    setError('');
                  }}
                  disabled={submitting}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {claim.review && (
        <div className="claim-section">
          <h3>Adjuster Review</h3>
          <div className="info-grid">
            <div className="info-item">
              <div className="info-label">Reviewed By</div>
              <div className="info-value">{claim.review.reviewedBy}</div>
            </div>
            <div className="info-item">
              <div className="info-label">Reviewed At</div>
              <div className="info-value">{formatDateTime(claim.review.reviewedAt)}</div>
            </div>
            <div className="info-item">
              <div className="info-label">Decision</div>
              <div className="info-value">{claim.review.decision}</div>
            </div>
          </div>
          {claim.review.notes && (
            <div style={{ marginTop: '15px' }}>
              <div className="info-label">Notes</div>
              <p style={{ color: '#333', marginTop: '5px' }}>{claim.review.notes}</p>
            </div>
          )}
        </div>
      )}

      {/* Payment Processing Section */}
      {isAdjuster() && claim.status === 'APPROVED' && !claim.paymentInfo && (
        <div className="claim-section" style={{ backgroundColor: '#e8f5e9', border: '2px solid #4CAF50' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ margin: 0 }}>Process Payment</h3>
            <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#388e3c' }}>
              Amount: ${claim.approvedAmount?.toLocaleString() || 'N/A'}
            </div>
          </div>
          <p style={{ color: '#666', marginBottom: '15px' }}>
            This claim has been approved. Click below to process the payment.
          </p>
          <button
            className="btn-primary"
            onClick={async () => {
              if (window.confirm(`Process payment of $${claim.approvedAmount?.toLocaleString()}?`)) {
                try {
                  setError('');
                  await claimsApi.processPayment({
                    claimId: claim.claimId,
                    paymentMethod: 'BANK_TRANSFER',
                  });
                  await fetchClaimDetail();
                } catch (err) {
                  setError('Failed to process payment. Please try again.');
                }
              }
            }}
          >
            Process Payment
          </button>
        </div>
      )}

      {/* Payment Information */}
      {claim.paymentInfo && (
        <div className="claim-section">
          <h3>Payment Information</h3>
          <div className="info-grid">
            <div className="info-item">
              <div className="info-label">Amount Paid</div>
              <div className="info-value" style={{ color: '#388e3c', fontWeight: 'bold' }}>
                ${claim.paymentInfo.amount.toLocaleString()}
              </div>
            </div>
            <div className="info-item">
              <div className="info-label">Payment Reference</div>
              <div className="info-value">{claim.paymentInfo.paymentReference}</div>
            </div>
            <div className="info-item">
              <div className="info-label">Processed At</div>
              <div className="info-value">{formatDateTime(claim.paymentInfo.processedAt)}</div>
            </div>
            <div className="info-item">
              <div className="info-label">Processed By</div>
              <div className="info-value">{claim.paymentInfo.processedBy}</div>
            </div>
            <div className="info-item">
              <div className="info-label">Payment Method</div>
              <div className="info-value">{claim.paymentInfo.paymentMethod.replace(/_/g, ' ')}</div>
            </div>
          </div>
        </div>
      )}

      <div className="history-timeline">
        <h3>Claim History</h3>
        {claim.history && claim.history.length > 0 ? (
          claim.history
            .slice()
            .reverse()
            .map((entry, index) => (
              <div key={index} className="timeline-item">
                <div className="timeline-status">{entry.status.replace(/_/g, ' ')}</div>
                <div className="timeline-time">{formatDateTime(entry.timestamp)}</div>
                {entry.note && <div className="timeline-note">{entry.note}</div>}
                {entry.updatedBy && (
                  <div className="timeline-time" style={{ marginTop: '5px' }}>
                    by {entry.updatedBy}
                  </div>
                )}
              </div>
            ))
        ) : (
          <p style={{ color: '#666' }}>No history available</p>
        )}
      </div>
    </div>
  );
};

export default ClaimDetail;
