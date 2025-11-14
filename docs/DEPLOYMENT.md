# Deployment Guide

This guide provides step-by-step instructions for deploying the Serverless Life Insurance Claims Processing Application to AWS.

## Prerequisites

Before deploying, ensure you have:

1. **AWS Account** with appropriate permissions
2. **AWS CLI** installed and configured
   ```bash
   aws configure
   ```
3. **AWS SAM CLI** installed
   ```bash
   # Install SAM CLI
   # macOS
   brew install aws-sam-cli

   # Windows
   # Download from: https://aws.amazon.com/serverless/sam/
   ```
4. **Node.js 18.x** or later
5. **Git** installed

## Architecture Overview

The application consists of:
- **Backend**: AWS Lambda functions (Node.js)
- **API**: Amazon API Gateway
- **Database**: Amazon DynamoDB
- **Authentication**: Amazon Cognito
- **Storage**: Amazon S3
- **Events**: Amazon EventBridge
- **Notifications**: Amazon SNS
- **Frontend**: React SPA (deployed to S3 + CloudFront)

## Deployment Steps

### Step 1: Clone and Prepare

```bash
# Clone or navigate to the project
cd insurance-claims-app

# Install backend dependencies
cd backend/layers/common/nodejs
npm install
cd ../../../..
```

### Step 2: Deploy Backend Infrastructure

```bash
# Navigate to infrastructure directory
cd infrastructure

# Build the application
sam build

# Deploy with guided prompts (first time)
sam deploy --guided

# Follow the prompts:
# - Stack Name: insurance-claims-dev
# - AWS Region: us-east-1 (or your preferred region)
# - Environment: dev
# - Confirm changes before deploy: Y
# - Allow SAM CLI IAM role creation: Y
# - Save arguments to configuration file: Y
```

**Important**: Save the outputs from the deployment. You'll need:
- `ApiEndpoint`
- `UserPoolId`
- `UserPoolClientId`
- `DocumentsBucketName`

### Step 3: Create Cognito Users

After deployment, create test users:

```bash
# Create a claimant user
aws cognito-idp admin-create-user \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username claimant@example.com \
  --user-attributes Name=email,Value=claimant@example.com Name=name,Value="John Claimant" \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

# Add user to Claimants group
aws cognito-idp admin-add-user-to-group \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username claimant@example.com \
  --group-name Claimants

# Create an adjuster user
aws cognito-idp admin-create-user \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username adjuster@example.com \
  --user-attributes Name=email,Value=adjuster@example.com Name=name,Value="Jane Adjuster" \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

# Add user to Adjusters group
aws cognito-idp admin-add-user-to-group \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username adjuster@example.com \
  --group-name Adjusters
```

### Step 4: Configure Frontend

Update the frontend configuration with your deployed resources:

```bash
# Navigate to frontend directory
cd ../frontend

# Create .env file
cat > .env << EOF
REACT_APP_API_ENDPOINT=<YOUR_API_ENDPOINT>
REACT_APP_AWS_REGION=<YOUR_AWS_REGION>
REACT_APP_USER_POOL_ID=<YOUR_USER_POOL_ID>
REACT_APP_USER_POOL_CLIENT_ID=<YOUR_USER_POOL_CLIENT_ID>
REACT_APP_DOCUMENTS_BUCKET=<YOUR_DOCUMENTS_BUCKET>
EOF

# Install dependencies
npm install

# Build the application
npm run build
```

### Step 5: Deploy Frontend

#### Option A: Deploy to S3 + CloudFront (Recommended)

```bash
# Create S3 bucket for frontend
aws s3 mb s3://insurance-claims-frontend-$(aws sts get-caller-identity --query Account --output text)

# Enable static website hosting
aws s3 website s3://insurance-claims-frontend-$(aws sts get-caller-identity --query Account --output text) \
  --index-document index.html \
  --error-document index.html

# Upload build files
aws s3 sync build/ s3://insurance-claims-frontend-$(aws sts get-caller-identity --query Account --output text) \
  --delete

# Create CloudFront distribution (optional, for HTTPS and CDN)
# This can be done through AWS Console or CLI
```

#### Option B: Local Development

```bash
# Run locally for testing
npm start

# Application will be available at http://localhost:3000
```

### Step 6: Configure CORS

Update the API Gateway CORS settings if needed:

```bash
# The SAM template includes CORS configuration, but you may need to adjust
# allowed origins in production to match your CloudFront distribution or domain
```

### Step 7: Verify Deployment

1. **Test API Endpoints**:
   ```bash
   # Health check (if you add one)
   curl <YOUR_API_ENDPOINT>/claims
   ```

2. **Test Frontend**:
   - Navigate to your S3 website endpoint or CloudFront URL
   - Try logging in with the test users
   - Submit a test claim
   - Review claims in the dashboard

## Subsequent Deployments

For updates after initial deployment:

```bash
# Backend updates
cd infrastructure
sam build
sam deploy

# Frontend updates
cd frontend
npm run build
aws s3 sync build/ s3://your-frontend-bucket --delete
```

## Environment-Specific Deployments

### Production Deployment

```bash
# Deploy to production
sam deploy --config-env prod --parameter-overrides Environment=prod

# Or with guided setup
sam deploy --guided --config-env prod
```

### Staging Deployment

```bash
# Deploy to staging
sam deploy --config-env staging --parameter-overrides Environment=staging
```

## Monitoring and Logs

### View Lambda Logs

```bash
# View logs for a specific function
sam logs -n SubmitFNOLFunction --stack-name insurance-claims-dev --tail

# View logs with filter
sam logs -n SubmitFNOLFunction --stack-name insurance-claims-dev --filter "ERROR"
```

### CloudWatch Dashboard

Access CloudWatch in AWS Console to:
- Monitor Lambda invocations and errors
- Track DynamoDB operations
- Review API Gateway metrics

## Cleanup

To remove all resources:

```bash
# Delete the stack
sam delete --stack-name insurance-claims-dev

# Delete the frontend bucket
aws s3 rb s3://insurance-claims-frontend-$(aws sts get-caller-identity --query Account --output text) --force
```

## Troubleshooting

### Common Issues

1. **CORS Errors**:
   - Ensure API Gateway CORS is configured correctly
   - Check that the frontend is using the correct API endpoint

2. **Authentication Errors**:
   - Verify Cognito User Pool and Client IDs are correct
   - Ensure users are confirmed in Cognito

3. **Permission Errors**:
   - Check IAM roles for Lambda functions
   - Verify DynamoDB table permissions

4. **Build Failures**:
   - Ensure all npm dependencies are installed
   - Check Node.js version compatibility

### Enable Debug Logging

```bash
# Enable SAM debug logging
sam deploy --debug

# Enable verbose npm logging
npm run build --verbose
```

## Security Best Practices

1. **Use Environment Variables**: Never commit sensitive credentials
2. **Enable MFA**: For Cognito users in production
3. **Use HTTPS**: Always use CloudFront with SSL/TLS
4. **Rotate Secrets**: Regularly rotate credentials
5. **Enable WAF**: Use AWS WAF for API Gateway in production
6. **Monitor Logs**: Set up CloudWatch alarms for errors

## Cost Optimization

- Use DynamoDB on-demand billing for variable workloads
- Enable S3 lifecycle policies for old documents
- Use CloudFront caching to reduce API calls
- Set appropriate Lambda memory and timeout settings

## Support

For issues and questions:
- Check CloudWatch Logs
- Review AWS documentation
- Check SAM CLI issues on GitHub
