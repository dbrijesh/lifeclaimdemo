import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { claimsApi } from '../../services/api';
import './Claims.css';

const FNOLForm = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const [formData, setFormData] = useState({
    // Claimant Information
    claimant: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
      },
    },
    // Policy Information
    policyNumber: '',
    // Deceased Information
    deceased: {
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      dateOfDeath: '',
      causeOfDeath: '',
      placeOfDeath: '',
    },
    relationshipToDeceased: '',
    description: '',
  });

  const handleChange = (e, section, subsection) => {
    const { name, value } = e.target;

    if (subsection) {
      setFormData({
        ...formData,
        [section]: {
          ...formData[section],
          [subsection]: {
            ...formData[section][subsection],
            [name]: value,
          },
        },
      });
    } else if (section) {
      setFormData({
        ...formData,
        [section]: {
          ...formData[section],
          [name]: value,
        },
      });
    } else {
      setFormData({
        ...formData,
        [name]: value,
      });
    }
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files);
    setSelectedFiles(files);
  };

  const removeFile = (index) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Prepare document metadata
      const documents = selectedFiles.map((file) => ({
        fileName: file.name,
        fileSize: file.size,
        contentType: file.type,
        category: file.name.includes('death') ? 'DEATH_CERTIFICATE' : 'OTHER',
      }));

      // Submit claim with document metadata
      const submitData = {
        ...formData,
        documents,
      };

      const response = await claimsApi.submitFNOL(submitData);

      if (response.data) {
        // Upload files to S3 using presigned URLs
        if (response.data.uploadUrls && response.data.uploadUrls.length > 0) {
          await Promise.all(
            response.data.uploadUrls.map(async (urlInfo, index) => {
              const file = selectedFiles[index];
              await fetch(urlInfo.uploadUrl, {
                method: 'PUT',
                body: file,
                headers: {
                  'Content-Type': file.type,
                },
              });
            })
          );
        }

        setSuccess(true);
        setTimeout(() => {
          navigate(`/claims/${response.data.claimId}`);
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit claim. Please try again.');
      console.error('FNOL submission error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fnol-container">
      <h2>First Notice of Loss (FNOL)</h2>
      <p className="subtitle">Please provide the following information to submit a life insurance claim</p>

      {error && <div className="error-message">{error}</div>}
      {success && (
        <div className="success-message">
          Claim submitted successfully! Redirecting to claim details...
        </div>
      )}

      <form onSubmit={handleSubmit} className="fnol-form">
        {/* Claimant Information */}
        <section className="form-section">
          <h3>Claimant Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                name="firstName"
                value={formData.claimant.firstName}
                onChange={(e) => handleChange(e, 'claimant')}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                name="lastName"
                value={formData.claimant.lastName}
                onChange={(e) => handleChange(e, 'claimant')}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email *</label>
              <input
                type="email"
                name="email"
                value={formData.claimant.email}
                onChange={(e) => handleChange(e, 'claimant')}
                required
              />
            </div>
            <div className="form-group">
              <label>Phone *</label>
              <input
                type="tel"
                name="phone"
                value={formData.claimant.phone}
                onChange={(e) => handleChange(e, 'claimant')}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Date of Birth *</label>
            <input
              type="date"
              name="dateOfBirth"
              value={formData.claimant.dateOfBirth}
              onChange={(e) => handleChange(e, 'claimant')}
              required
            />
          </div>

          <h4>Address</h4>
          <div className="form-group">
            <label>Street *</label>
            <input
              type="text"
              name="street"
              value={formData.claimant.address.street}
              onChange={(e) => handleChange(e, 'claimant', 'address')}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>City *</label>
              <input
                type="text"
                name="city"
                value={formData.claimant.address.city}
                onChange={(e) => handleChange(e, 'claimant', 'address')}
                required
              />
            </div>
            <div className="form-group">
              <label>State *</label>
              <input
                type="text"
                name="state"
                value={formData.claimant.address.state}
                onChange={(e) => handleChange(e, 'claimant', 'address')}
                required
              />
            </div>
            <div className="form-group">
              <label>ZIP Code *</label>
              <input
                type="text"
                name="zipCode"
                value={formData.claimant.address.zipCode}
                onChange={(e) => handleChange(e, 'claimant', 'address')}
                required
              />
            </div>
          </div>
        </section>

        {/* Policy Information */}
        <section className="form-section">
          <h3>Policy Information</h3>
          <div className="form-group">
            <label>Policy Number *</label>
            <input
              type="text"
              name="policyNumber"
              value={formData.policyNumber}
              onChange={(e) => handleChange(e)}
              required
            />
          </div>
        </section>

        {/* Deceased Information */}
        <section className="form-section">
          <h3>Deceased Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label>First Name *</label>
              <input
                type="text"
                name="firstName"
                value={formData.deceased.firstName}
                onChange={(e) => handleChange(e, 'deceased')}
                required
              />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input
                type="text"
                name="lastName"
                value={formData.deceased.lastName}
                onChange={(e) => handleChange(e, 'deceased')}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Date of Birth *</label>
              <input
                type="date"
                name="dateOfBirth"
                value={formData.deceased.dateOfBirth}
                onChange={(e) => handleChange(e, 'deceased')}
                required
              />
            </div>
            <div className="form-group">
              <label>Date of Death *</label>
              <input
                type="date"
                name="dateOfDeath"
                value={formData.deceased.dateOfDeath}
                onChange={(e) => handleChange(e, 'deceased')}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Cause of Death *</label>
            <input
              type="text"
              name="causeOfDeath"
              value={formData.deceased.causeOfDeath}
              onChange={(e) => handleChange(e, 'deceased')}
              required
            />
          </div>

          <div className="form-group">
            <label>Place of Death *</label>
            <input
              type="text"
              name="placeOfDeath"
              value={formData.deceased.placeOfDeath}
              onChange={(e) => handleChange(e, 'deceased')}
              required
            />
          </div>
        </section>

        {/* Relationship */}
        <section className="form-section">
          <h3>Relationship and Additional Information</h3>
          <div className="form-group">
            <label>Relationship to Deceased *</label>
            <select
              name="relationshipToDeceased"
              value={formData.relationshipToDeceased}
              onChange={(e) => handleChange(e)}
              required
            >
              <option value="">Select relationship</option>
              <option value="SPOUSE">Spouse</option>
              <option value="CHILD">Child</option>
              <option value="PARENT">Parent</option>
              <option value="SIBLING">Sibling</option>
              <option value="BENEFICIARY">Beneficiary</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>Additional Information</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={(e) => handleChange(e)}
              rows="4"
              placeholder="Please provide any additional information that may be relevant to this claim..."
            />
          </div>
        </section>

        {/* Document Upload */}
        <section className="form-section">
          <h3>Supporting Documents</h3>
          <div className="form-group">
            <label>Upload Documents (Optional)</label>
            <p style={{ fontSize: '13px', color: '#666', marginBottom: '10px' }}>
              Upload death certificate, policy documents, or other supporting files (PDF, JPG, PNG)
            </p>
            <input
              type="file"
              onChange={handleFileChange}
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              style={{ marginBottom: '10px' }}
            />
            {selectedFiles.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                <strong>Selected files:</strong>
                <ul style={{ listStyle: 'none', padding: 0, marginTop: '5px' }}>
                  {selectedFiles.map((file, index) => (
                    <li
                      key={index}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px',
                        backgroundColor: '#f5f5f5',
                        marginBottom: '5px',
                        borderRadius: '4px',
                      }}
                    >
                      <span>
                        {file.name} ({(file.size / 1024).toFixed(2)} KB)
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#d32f2f',
                          cursor: 'pointer',
                          fontSize: '18px',
                        }}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        <div className="form-actions">
          <button type="button" onClick={() => navigate('/dashboard')} className="btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Submitting...' : 'Submit Claim'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default FNOLForm;
