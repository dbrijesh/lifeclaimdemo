# AWS Credentials Configuration Guide

## Option 1: Configure via AWS CLI (Recommended)

Run this command and enter your credentials when prompted:

```bash
aws configure
```

You'll be asked for:
1. **AWS Access Key ID**: Your access key (from IAM user)
2. **AWS Secret Access Key**: Your secret key (from IAM user)
3. **Default region**: e.g., `us-east-1` (recommended)
4. **Default output format**: `json` (recommended)

## Option 2: If You Don't Have AWS Credentials

### Create an IAM User with Required Permissions:

1. Log into AWS Console: https://console.aws.amazon.com
2. Go to IAM → Users → Create User
3. User name: `insurance-claims-deployer`
4. Click "Next"
5. Attach policies:
   - `AdministratorAccess` (for initial deployment)
   - Or create custom policy with these permissions:
     - CloudFormation
     - Lambda
     - API Gateway
     - DynamoDB
     - S3
     - Cognito
     - IAM (to create roles)
     - EventBridge
     - SNS
6. Click "Next" → "Create User"
7. Click on the user → "Security Credentials" tab
8. Click "Create Access Key"
9. Choose "CLI" as use case
10. Save the Access Key ID and Secret Access Key

### Then run:
```bash
aws configure
```

And enter the keys you just created.

## Option 3: Use AWS SSO (If your org uses it)

```bash
aws configure sso
```

## Verify Configuration

After configuring, verify it works:

```bash
aws sts get-caller-identity
```

You should see your account ID and user ARN.

## Next Steps

Once AWS credentials are configured:
1. Install SAM CLI (if not done)
2. Run the deployment script
