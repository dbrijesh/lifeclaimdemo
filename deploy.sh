#!/bin/bash

# Deployment script for Insurance Claims Application
# This script deploys the entire backend infrastructure

set -e  # Exit on error

echo "=========================================="
echo "Insurance Claims App - Deployment Script"
echo "=========================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
echo "Checking prerequisites..."

# Check AWS CLI
if ! command -v aws &> /dev/null; then
    echo -e "${RED}Error: AWS CLI is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ AWS CLI found${NC}"

# Check SAM CLI
if ! command -v sam &> /dev/null; then
    echo -e "${RED}Error: AWS SAM CLI is not installed${NC}"
    echo "Install from: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html"
    exit 1
fi
echo -e "${GREEN}✓ SAM CLI found${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Node.js found ($(node --version))${NC}"

# Check AWS credentials
if ! aws sts get-caller-identity &> /dev/null; then
    echo -e "${RED}Error: AWS credentials not configured${NC}"
    echo "Run: aws configure"
    exit 1
fi
echo -e "${GREEN}✓ AWS credentials configured${NC}"

ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo -e "${GREEN}  AWS Account: $ACCOUNT_ID${NC}"
echo ""

# Ask for environment
read -p "Enter environment (dev/staging/prod) [default: dev]: " ENVIRONMENT
ENVIRONMENT=${ENVIRONMENT:-dev}

echo -e "${YELLOW}Deploying to environment: $ENVIRONMENT${NC}"
echo ""

# Step 1: Install backend dependencies
echo "Step 1: Installing Lambda layer dependencies..."
cd backend/layers/common/nodejs
npm install --production
cd ../../../..
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

# Step 2: Build SAM application
echo "Step 2: Building SAM application..."
cd infrastructure
sam build
echo -e "${GREEN}✓ Build complete${NC}"
echo ""

# Step 3: Deploy SAM application
echo "Step 3: Deploying to AWS..."
echo -e "${YELLOW}This will create AWS resources and may take 5-10 minutes...${NC}"
echo ""

# Check if this is first deployment
if sam list stack-outputs --stack-name "insurance-claims-$ENVIRONMENT" --region us-east-1 &> /dev/null; then
    echo "Stack exists, deploying updates..."
    sam deploy --config-env default --parameter-overrides Environment=$ENVIRONMENT
else
    echo "First deployment, running guided setup..."
    sam deploy --guided --parameter-overrides Environment=$ENVIRONMENT
fi

echo -e "${GREEN}✓ Deployment complete${NC}"
echo ""

# Step 4: Get outputs
echo "Step 4: Retrieving deployment outputs..."
API_ENDPOINT=$(sam list stack-outputs --stack-name "insurance-claims-$ENVIRONMENT" --output json | grep -A 1 "ApiEndpoint" | grep "OutputValue" | cut -d'"' -f4)
USER_POOL_ID=$(sam list stack-outputs --stack-name "insurance-claims-$ENVIRONMENT" --output json | grep -A 1 "UserPoolId" | grep "OutputValue" | cut -d'"' -f4)
USER_POOL_CLIENT_ID=$(sam list stack-outputs --stack-name "insurance-claims-$ENVIRONMENT" --output json | grep -A 1 "UserPoolClientId" | grep "OutputValue" | cut -d'"' -f4)
DOCUMENTS_BUCKET=$(sam list stack-outputs --stack-name "insurance-claims-$ENVIRONMENT" --output json | grep -A 1 "DocumentsBucketName" | grep "OutputValue" | cut -d'"' -f4)

echo ""
echo "=========================================="
echo "Deployment Summary"
echo "=========================================="
echo -e "Environment:        ${GREEN}$ENVIRONMENT${NC}"
echo -e "API Endpoint:       ${GREEN}$API_ENDPOINT${NC}"
echo -e "User Pool ID:       ${GREEN}$USER_POOL_ID${NC}"
echo -e "Client ID:          ${GREEN}$USER_POOL_CLIENT_ID${NC}"
echo -e "Documents Bucket:   ${GREEN}$DOCUMENTS_BUCKET${NC}"
echo "=========================================="
echo ""

# Step 5: Create frontend .env file
echo "Step 5: Creating frontend configuration..."
cd ../frontend

cat > .env << EOF
REACT_APP_API_ENDPOINT=$API_ENDPOINT
REACT_APP_AWS_REGION=us-east-1
REACT_APP_USER_POOL_ID=$USER_POOL_ID
REACT_APP_USER_POOL_CLIENT_ID=$USER_POOL_CLIENT_ID
REACT_APP_DOCUMENTS_BUCKET=$DOCUMENTS_BUCKET
EOF

echo -e "${GREEN}✓ Frontend .env file created${NC}"
echo ""

# Step 6: Prompt for test user creation
echo "=========================================="
echo "Next Steps"
echo "=========================================="
echo ""
echo "1. Create a test user:"
echo -e "${YELLOW}"
cat << 'EOF'
aws cognito-idp admin-create-user \
  --user-pool-id <USER_POOL_ID> \
  --username test@example.com \
  --user-attributes Name=email,Value=test@example.com Name=name,Value="Test User" \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

aws cognito-idp admin-add-user-to-group \
  --user-pool-id <USER_POOL_ID> \
  --username test@example.com \
  --group-name Claimants

aws cognito-idp admin-set-user-password \
  --user-pool-id <USER_POOL_ID> \
  --username test@example.com \
  --password Password123! \
  --permanent
EOF
echo -e "${NC}"
echo ""
echo "2. Install frontend dependencies and start:"
echo -e "${YELLOW}"
echo "   cd frontend"
echo "   npm install"
echo "   npm start"
echo -e "${NC}"
echo ""
echo "3. Access the application at: http://localhost:3000"
echo ""
echo -e "${GREEN}Deployment completed successfully!${NC}"
