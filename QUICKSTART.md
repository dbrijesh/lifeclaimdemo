# Quick Start Guide

Get the Serverless Life Insurance Claims Processing Application up and running quickly.

## Prerequisites

Before you begin, ensure you have:

- ✅ AWS Account with admin access
- ✅ AWS CLI installed and configured (`aws configure`)
- ✅ AWS SAM CLI installed
- ✅ Node.js 18.x or later
- ✅ Git

## Quick Setup (5 Steps)

### Step 1: Install AWS SAM CLI

```bash
# macOS
brew install aws-sam-cli

# Windows (use installer from AWS website)
# https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html

# Verify installation
sam --version
```

### Step 2: Navigate to Project

```bash
cd insurance-claims-app
```

### Step 3: Deploy Backend

```bash
# Install dependencies for Lambda layer
cd backend/layers/common/nodejs
npm install
cd ../../../..

# Deploy infrastructure
cd infrastructure
sam build
sam deploy --guided

# When prompted:
# - Stack Name: insurance-claims-dev
# - AWS Region: us-east-1 (or your preferred region)
# - Environment: dev
# - Confirm changes: Y
# - Allow SAM CLI IAM role creation: Y
# - Save to config file: Y
# - Config file: samconfig.toml
# - Config environment: default

# ⚠️ Save the output values (API endpoint, User Pool ID, etc.)
```

### Step 4: Create Test Users

```bash
# Replace <YOUR_USER_POOL_ID> with the value from Step 3 output

# Create claimant user
aws cognito-idp admin-create-user \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username claimant@example.com \
  --user-attributes Name=email,Value=claimant@example.com Name=name,Value="John Claimant" \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

# Add to Claimants group
aws cognito-idp admin-add-user-to-group \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username claimant@example.com \
  --group-name Claimants

# Set permanent password
aws cognito-idp admin-set-user-password \
  --user-pool-id <YOUR_USER_POOL_ID> \
  --username claimant@example.com \
  --password Password123! \
  --permanent
```

### Step 5: Run Frontend Locally

```bash
# Navigate to frontend
cd ../frontend

# Create .env file with your values from Step 3
cat > .env << 'EOF'
REACT_APP_API_ENDPOINT=https://YOUR_API_ID.execute-api.us-east-1.amazonaws.com/dev
REACT_APP_AWS_REGION=us-east-1
REACT_APP_USER_POOL_ID=YOUR_USER_POOL_ID
REACT_APP_USER_POOL_CLIENT_ID=YOUR_USER_POOL_CLIENT_ID
REACT_APP_DOCUMENTS_BUCKET=YOUR_BUCKET_NAME
EOF

# Install dependencies
npm install

# Start development server
npm start
```

The app will open at `http://localhost:3000`

## Test the Application

### 1. Login
- Email: `claimant@example.com`
- Password: `Password123!`

### 2. Submit a Claim
- Click "Submit New Claim"
- Fill in the FNOL form with test data
- Submit the claim

### 3. View Claims
- Navigate to dashboard
- See your submitted claim
- Click to view details

## Common Issues & Solutions

### Issue: SAM deploy fails with "Unable to upload artifact"

**Solution**: Create an S3 bucket for SAM deployments
```bash
aws s3 mb s3://sam-deployments-$(aws sts get-caller-identity --query Account --output text)
sam deploy --guided --s3-bucket sam-deployments-$(aws sts get-caller-identity --query Account --output text)
```

### Issue: CORS errors in browser console

**Solution**: Verify the API endpoint in `.env` is correct and matches the deployed API Gateway URL

### Issue: Login fails with "User does not exist"

**Solution**: Ensure you created the user and set a permanent password (see Step 4)

### Issue: npm install fails

**Solution**: Update Node.js to 18.x or later
```bash
node --version  # Should be 18.x or higher
```

## Sample Test Data

Use this data when submitting a test claim:

**Claimant Information:**
- First Name: John
- Last Name: Doe
- Email: john.doe@example.com
- Phone: +1-555-0123
- Date of Birth: 1980-01-15
- Address: 123 Main St, Springfield, IL 62701

**Policy Information:**
- Policy Number: POL-12345678

**Deceased Information:**
- First Name: Jane
- Last Name: Doe
- Date of Birth: 1950-05-20
- Date of Death: 2024-01-15
- Cause of Death: Natural causes
- Place of Death: Springfield General Hospital

**Relationship:** Spouse

## What's Next?

1. **Create an Adjuster User**: Follow Step 4 but use `Adjusters` group
2. **Deploy Frontend to S3**: See [DEPLOYMENT.md](docs/DEPLOYMENT.md)
3. **Explore the API**: See [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)
4. **Customize**: Modify Lambda functions, add new features

## Project Structure

```
insurance-claims-app/
├── backend/
│   ├── functions/              # Lambda function code
│   │   ├── fnol/              # FNOL submission
│   │   ├── claims/            # Claims operations
│   │   ├── adjusters/         # Adjuster operations
│   │   └── notifications/     # Event handlers
│   └── layers/common/         # Shared code
├── frontend/                   # React application
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── services/          # API client
│   │   └── context/           # Auth context
├── infrastructure/            # AWS SAM template
│   └── template.yaml          # Infrastructure as Code
└── docs/                      # Documentation
```

## Cleanup

To delete all AWS resources:

```bash
cd infrastructure
sam delete --stack-name insurance-claims-dev
```

## Support & Documentation

- 📚 [Full Deployment Guide](docs/DEPLOYMENT.md)
- 🏗️ [Architecture Documentation](docs/ARCHITECTURE.md)
- 🔌 [API Documentation](docs/API_DOCUMENTATION.md)
- 📖 [Main README](README.md)

## Need Help?

- Check CloudWatch Logs for Lambda function errors
- Verify AWS credentials: `aws sts get-caller-identity`
- Ensure all services are in the same AWS region
- Review SAM deployment outputs for correct values

Happy coding! 🚀
