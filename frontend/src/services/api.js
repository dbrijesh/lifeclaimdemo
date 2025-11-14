import axios from 'axios';
import { fetchAuthSession } from 'aws-amplify/auth';
import { awsConfig } from '../config';

// Create axios instance
const api = axios.create({
  baseURL: awsConfig.apiEndpoint,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      console.log('[API] Fetching auth session...');
      const session = await fetchAuthSession();
      console.log('[API] Session retrieved:', {
        hasTokens: !!session.tokens,
        hasIdToken: !!session.tokens?.idToken
      });

      const token = session.tokens?.idToken?.toString();

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('[API] Token added to request');
      } else {
        console.warn('[API] No token available - user may not be authenticated');
      }
    } catch (error) {
      console.error('[API] Error getting auth token:', error);
      console.error('[API] Error details:', {
        message: error.message,
        name: error.name,
        stack: error.stack
      });
    }
    return config;
  },
  (error) => {
    console.error('[API] Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log('[API] Request successful:', {
      url: response.config.url,
      status: response.status
    });
    return response;
  },
  (error) => {
    console.error('[API] Request failed:', {
      url: error.config?.url,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      message: error.message
    });

    if (error.response?.status === 401) {
      console.warn('[API] Unauthorized - redirecting to login');
      // Redirect to login or refresh token
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API methods
export const claimsApi = {
  // FNOL
  submitFNOL: (data) => api.post('/fnol', data),

  // Claims
  getClaims: (params) => api.get('/claims', { params }),
  getClaimById: (claimId) => api.get(`/claims/${claimId}`),
  updateClaimStatus: (claimId, data) => api.put(`/claims/${claimId}/status`, data),
  uploadDocument: (claimId, data) => api.post(`/claims/${claimId}/documents`, data),

  // Adjuster
  assignClaim: (data) => api.post('/adjusters/assign', data),
  reviewClaim: (data) => api.post('/adjusters/review', data),
  processPayment: (data) => api.post('/adjusters/payment', data),
};

export default api;
