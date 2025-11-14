@echo off
REM Deployment script for Insurance Claims Application (Windows)
REM This script deploys the entire backend infrastructure

setlocal enabledelayedexpansion

echo ==========================================
echo Insurance Claims App - Deployment Script
echo ==========================================
echo.

REM Check prerequisites
echo Checking prerequisites...

REM Check AWS CLI
where aws >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] AWS CLI is not installed
    exit /b 1
)
echo [OK] AWS CLI found

REM Check SAM CLI
where sam >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] AWS SAM CLI is not installed
    echo Install from: https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html
    exit /b 1
)
echo [OK] SAM CLI found

REM Check Node.js
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed
    exit /b 1
)
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo [OK] Node.js found (%NODE_VERSION%)

REM Check AWS credentials
aws sts get-caller-identity >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] AWS credentials not configured
    echo Run: aws configure
    exit /b 1
)
echo [OK] AWS credentials configured

for /f "tokens=*" %%i in ('aws sts get-caller-identity --query Account --output text') do set ACCOUNT_ID=%%i
echo   AWS Account: %ACCOUNT_ID%
echo.

REM Ask for environment
set /p ENVIRONMENT="Enter environment (dev/staging/prod) [default: dev]: "
if "%ENVIRONMENT%"=="" set ENVIRONMENT=dev

echo Deploying to environment: %ENVIRONMENT%
echo.

REM Step 1: Install backend dependencies
echo Step 1: Installing Lambda layer dependencies...
cd backend\layers\common\nodejs
call npm install --production
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install dependencies
    exit /b 1
)
cd ..\..\..\..
echo [OK] Dependencies installed
echo.

REM Step 2: Build SAM application
echo Step 2: Building SAM application...
cd infrastructure
call sam build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Build failed
    exit /b 1
)
echo [OK] Build complete
echo.

REM Step 3: Deploy SAM application
echo Step 3: Deploying to AWS...
echo This will create AWS resources and may take 5-10 minutes...
echo.

REM Check if stack exists
aws cloudformation describe-stacks --stack-name insurance-claims-%ENVIRONMENT% >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo Stack exists, deploying updates...
    call sam deploy --config-env default --parameter-overrides Environment=%ENVIRONMENT% --no-confirm-changeset
) else (
    echo First deployment, running guided setup...
    call sam deploy --guided --parameter-overrides Environment=%ENVIRONMENT%
)

if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Deployment failed
    exit /b 1
)
echo [OK] Deployment complete
echo.

REM Step 4: Get outputs
echo Step 4: Retrieving deployment outputs...

for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name insurance-claims-%ENVIRONMENT% --query "Stacks[0].Outputs[?OutputKey=='ApiEndpoint'].OutputValue" --output text') do set API_ENDPOINT=%%i
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name insurance-claims-%ENVIRONMENT% --query "Stacks[0].Outputs[?OutputKey=='UserPoolId'].OutputValue" --output text') do set USER_POOL_ID=%%i
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name insurance-claims-%ENVIRONMENT% --query "Stacks[0].Outputs[?OutputKey=='UserPoolClientId'].OutputValue" --output text') do set USER_POOL_CLIENT_ID=%%i
for /f "tokens=*" %%i in ('aws cloudformation describe-stacks --stack-name insurance-claims-%ENVIRONMENT% --query "Stacks[0].Outputs[?OutputKey=='DocumentsBucketName'].OutputValue" --output text') do set DOCUMENTS_BUCKET=%%i

echo.
echo ==========================================
echo Deployment Summary
echo ==========================================
echo Environment:        %ENVIRONMENT%
echo API Endpoint:       %API_ENDPOINT%
echo User Pool ID:       %USER_POOL_ID%
echo Client ID:          %USER_POOL_CLIENT_ID%
echo Documents Bucket:   %DOCUMENTS_BUCKET%
echo ==========================================
echo.

REM Step 5: Create frontend .env file
echo Step 5: Creating frontend configuration...
cd ..\frontend

(
echo REACT_APP_API_ENDPOINT=%API_ENDPOINT%
echo REACT_APP_AWS_REGION=us-east-1
echo REACT_APP_USER_POOL_ID=%USER_POOL_ID%
echo REACT_APP_USER_POOL_CLIENT_ID=%USER_POOL_CLIENT_ID%
echo REACT_APP_DOCUMENTS_BUCKET=%DOCUMENTS_BUCKET%
) > .env

echo [OK] Frontend .env file created
echo.

REM Step 6: Create user creation script
echo Step 6: Creating user setup script...

(
echo @echo off
echo REM Create test users for the application
echo.
echo echo Creating claimant user...
echo aws cognito-idp admin-create-user --user-pool-id %USER_POOL_ID% --username claimant@example.com --user-attributes Name=email,Value=claimant@example.com Name=name,Value="John Claimant" --temporary-password TempPass123! --message-action SUPPRESS
echo.
echo aws cognito-idp admin-add-user-to-group --user-pool-id %USER_POOL_ID% --username claimant@example.com --group-name Claimants
echo.
echo aws cognito-idp admin-set-user-password --user-pool-id %USER_POOL_ID% --username claimant@example.com --password Password123! --permanent
echo.
echo echo [OK] Claimant user created
echo echo   Email: claimant@example.com
echo echo   Password: Password123!
echo.
echo echo Creating adjuster user...
echo aws cognito-idp admin-create-user --user-pool-id %USER_POOL_ID% --username adjuster@example.com --user-attributes Name=email,Value=adjuster@example.com Name=name,Value="Jane Adjuster" --temporary-password TempPass123! --message-action SUPPRESS
echo.
echo aws cognito-idp admin-add-user-to-group --user-pool-id %USER_POOL_ID% --username adjuster@example.com --group-name Adjusters
echo.
echo aws cognito-idp admin-set-user-password --user-pool-id %USER_POOL_ID% --username adjuster@example.com --password Password123! --permanent
echo.
echo echo [OK] Adjuster user created
echo echo   Email: adjuster@example.com
echo echo   Password: Password123!
echo.
echo pause
) > create-users.bat

echo [OK] User setup script created: create-users.bat
echo.

REM Print next steps
echo ==========================================
echo Next Steps
echo ==========================================
echo.
echo 1. Create test users by running:
echo    create-users.bat
echo.
echo 2. Install frontend dependencies and start:
echo    cd frontend
echo    npm install
echo    npm start
echo.
echo 3. Access the application at: http://localhost:3000
echo.
echo    Login with:
echo    Email: claimant@example.com
echo    Password: Password123!
echo.
echo [OK] Deployment completed successfully!
echo.

cd ..
pause
