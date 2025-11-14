# Deploy Now - Quick Guide

Follow these steps in order:

## ✅ Step 1: Install AWS SAM CLI

### Windows:
1. Download: https://github.com/aws/aws-sam-cli/releases/latest/download/AWS_SAM_CLI_64_PY3.msi
2. Run the installer
3. Restart your terminal

**Verify installation:**
```bash
sam --version
```

## ✅ Step 2: Configure AWS Credentials

You need AWS credentials to deploy. Choose one option:

### Option A: I Have AWS Credentials
```bash
aws configure
```
Enter:
- Access Key ID
- Secret Access Key
- Region: `us-east-1`
- Output format: `json`

### Option B: I Need to Create Credentials

1. Log into AWS Console: https://console.aws.amazon.com
2. Go to **IAM** → **Users** → **Create User**
3. User name: `insurance-deployer`
4. Click **Next**
5. Select **Attach policies directly**
6. Search and select: `AdministratorAccess`
7. Click **Next** → **Create User**
8. Click on the user → **Security Credentials** tab
9. Click **Create Access Key**
10. Choose **Command Line Interface (CLI)**
11. Click **Next** → **Create Access Key**
12. **Save the Access Key ID and Secret Access Key**
13. Run: `aws configure` and enter the credentials

**Verify:**
```bash
aws sts get-caller-identity
```

## ✅ Step 3: Deploy Backend (Automated)

I've created a deployment script for you!

### Windows:
```bash
cd D:\claude-code\insurance-claims-app
deploy.bat
```

### Linux/Mac:
```bash
cd insurance-claims-app
chmod +x deploy.sh
./deploy.sh
```

The script will:
- ✅ Install dependencies
- ✅ Build the application
- ✅ Deploy to AWS
- ✅ Create frontend configuration
- ✅ Generate user creation script

**⏱️ This takes 5-10 minutes**

## ✅ Step 4: Create Test Users

After deployment, run:

### Windows:
```bash
cd frontend
create-users.bat
```

### Linux/Mac:
```bash
cd frontend
# Use the AWS CLI commands from the deployment output
```

This creates:
- **Claimant**: claimant@example.com / Password123!
- **Adjuster**: adjuster@example.com / Password123!

## ✅ Step 5: Run Frontend

```bash
cd frontend
npm install
npm start
```

Application opens at: **http://localhost:3000**

## ✅ Step 6: Test the Application

1. **Login** as claimant:
   - Email: `claimant@example.com`
   - Password: `Password123!`

2. **Submit a claim**:
   - Click "Submit New Claim"
   - Fill in test data
   - Submit

3. **View dashboard**:
   - See your submitted claim
   - Check claim status

## 🎉 You're Done!

The application is now running with:
- Backend: AWS Lambda + API Gateway + DynamoDB
- Frontend: React app on localhost:3000
- Auth: Amazon Cognito

## 📝 What Was Created in AWS?

- ✅ 10 Lambda functions
- ✅ API Gateway REST API
- ✅ 3 DynamoDB tables
- ✅ Cognito User Pool
- ✅ S3 bucket for documents
- ✅ EventBridge event bus
- ✅ SNS topic for notifications

## 🔧 Troubleshooting

### SAM CLI not found
- Restart your terminal after installing
- Make sure installer completed successfully

### AWS credentials error
- Run: `aws configure`
- Verify with: `aws sts get-caller-identity`

### Deployment fails
- Check AWS credentials have admin permissions
- Ensure unique S3 bucket names
- Check CloudFormation console for errors

### Frontend won't start
- Run `npm install` in frontend folder
- Check `.env` file was created
- Verify API endpoint in `.env`

## 🧹 Cleanup (Delete Everything)

To remove all AWS resources:

```bash
cd infrastructure
sam delete --stack-name insurance-claims-dev
```

## 📚 Need More Help?

- Check [DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed steps
- See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it works
- Review [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) for API details

---

**Quick Commands Summary:**
```bash
# 1. Install SAM CLI (Windows - download MSI)
# 2. Configure AWS
aws configure

# 3. Deploy
cd D:\claude-code\insurance-claims-app
deploy.bat

# 4. Create users
cd frontend
create-users.bat

# 5. Run app
npm install
npm start

# 6. Open http://localhost:3000
```
