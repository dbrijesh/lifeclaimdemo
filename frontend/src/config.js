// AWS Configuration
// Replace these values with your actual AWS resources after deployment

export const awsConfig = {
  // API Gateway
  apiEndpoint: process.env.REACT_APP_API_ENDPOINT || 'https://your-api-id.execute-api.us-east-1.amazonaws.com/dev',

  // Cognito
  region: process.env.REACT_APP_AWS_REGION || 'us-east-1',
  userPoolId: process.env.REACT_APP_USER_POOL_ID || 'us-east-1_XXXXXXXXX',
  userPoolWebClientId: process.env.REACT_APP_USER_POOL_CLIENT_ID || 'XXXXXXXXXXXXXXXXXXXXXXXXXX',

  // S3
  documentsBucket: process.env.REACT_APP_DOCUMENTS_BUCKET || 'dev-insurance-claims-documents',
};

export const amplifyConfig = {
  Auth: {
    Cognito: {
      region: awsConfig.region,
      userPoolId: awsConfig.userPoolId,
      userPoolClientId: awsConfig.userPoolWebClientId,
      loginWith: {
        email: true,
      },
    },
  },
  API: {
    REST: {
      ClaimsAPI: {
        endpoint: awsConfig.apiEndpoint,
        region: awsConfig.region,
      },
    },
  },
};
