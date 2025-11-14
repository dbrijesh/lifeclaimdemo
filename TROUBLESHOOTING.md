# Troubleshooting Guide

## Error: "Failed to submit claim. Please try again."

I've added detailed logging to help diagnose this issue. Follow these steps:

### Step 1: Open Browser Console

1. Open the app at http://localhost:3001
2. Press `F12` to open Developer Tools
3. Click the **"Console"** tab
4. Clear the console (click the 🚫 icon)

### Step 2: Try Submitting Again

1. Fill out the FNOL form
2. Click "Submit Claim"
3. **Watch the Console tab**

### Step 3: Look for These Log Messages

You should see messages starting with `[API]`:

```
[API] Fetching auth session...
[API] Session retrieved: { hasTokens: true, hasIdToken: true }
[API] Token added to request
```

### What the Logs Tell You:

#### ✅ **If you see: "Token added to request"**
- Authentication is working
- The issue is with the Lambda function or API Gateway
- **Next**: Check CloudWatch logs (see below)

#### ❌ **If you see: "No token available - user may not be authenticated"**
- You're not properly logged in
- **Fix**:
  1. Logout (click Logout button)
  2. Login again with: `claimant@example.com` / `Password123!`
  3. Try submitting again

#### ❌ **If you see: "Error getting auth token"**
- Amplify authentication is failing
- **Check**: The error details logged after this message
- **Common cause**: Amplify configuration issue

#### ❌ **If you see: "Request failed: status: 401"**
- Token is being sent but API Gateway is rejecting it
- **Possible causes**:
  - Wrong User Pool ID in `.env`
  - Cognito authorizer configuration issue
- **Fix**: Verify `.env` file has correct values

#### ❌ **If you see: "Request failed: status: 500"**
- Lambda function error
- **Next**: Check CloudWatch logs

### Step 4: Check Network Tab

1. In Developer Tools, click **"Network"** tab
2. Submit the claim again
3. Find the `/fnol` request (it will be red if failed)
4. Click on it
5. Check:
   - **Headers** tab → Request Headers → Look for `Authorization: Bearer ...`
   - **Response** tab → See the actual error message
   - **Preview** tab → See formatted error

### Common Issues & Solutions

#### Issue 1: "No token available"

**Cause**: User not authenticated properly

**Solution**:
```bash
1. Logout
2. Clear browser cache (Ctrl+Shift+Delete)
3. Login again
4. Check if you see your email in the navbar
```

#### Issue 2: "fetchAuthSession is not defined"

**Cause**: AWS Amplify import issue

**Solution**: The code is correct for Amplify v6. If you see this, dependencies might not have installed correctly:
```bash
cd frontend
npm install aws-amplify @aws-amplify/ui-react
```

#### Issue 3: CORS Error

**Cause**: API Gateway CORS not configured OR request not reaching API

**Check**:
- Console shows: `Access to fetch at '...' from origin 'http://localhost:3001' has been blocked by CORS`
- **Solution**: API Gateway CORS is configured in the SAM template, but verify the API endpoint in `.env` is correct

#### Issue 4: "401 Unauthorized" even with token

**Cause**: Cognito configuration mismatch

**Check**:
1. Open `frontend/.env`
2. Verify:
   ```
   REACT_APP_USER_POOL_ID=us-east-1_Zyni1GQXh
   REACT_APP_USER_POOL_CLIENT_ID=5ec9e3p8tpr123k0qe4ckdilhs
   ```
3. These must match what was deployed

**Verify**:
```bash
aws cognito-idp describe-user-pool --user-pool-id us-east-1_Zyni1GQXh --region us-east-1
```

### Step 5: Manual API Test

Test if the API works at all:

```bash
# Should return: {"message":"Unauthorized"}
curl https://voz9bz81zl.execute-api.us-east-1.amazonaws.com/dev/claims
```

If you get a different error (timeout, connection refused, etc.), the API Gateway has an issue.

### Step 6: Check CloudWatch Logs

If the token is being sent correctly but still failing:

```bash
# Check Lambda logs
sam logs -n SubmitFNOLFunction --stack-name insurance-claims-dev --region us-east-1 --tail
```

Or go to AWS Console:
1. CloudWatch → Log Groups
2. Find `/aws/lambda/dev-SubmitFNOLFunction`
3. View recent log streams

### Step 7: Test Cognito Login Directly

Verify Cognito is working:

```bash
aws cognito-idp admin-initiate-auth \
  --user-pool-id us-east-1_Zyni1GQXh \
  --client-id 5ec9e3p8tpr123k0qe4ckdilhs \
  --auth-flow ADMIN_NO_SRP_AUTH \
  --auth-parameters USERNAME=claimant@example.com,PASSWORD=Password123! \
  --region us-east-1
```

If this fails, there's an issue with Cognito configuration.

### Step 8: Temporary Fix - Disable Auth

If you want to test the Lambda function without authentication:

1. Edit `infrastructure/template.yaml`
2. Find the `ClaimsApi` resource
3. Comment out the `Auth:` section
4. Redeploy: `sam deploy`

This allows unauthenticated requests for testing.

## What to Share

If you need more help, share:

1. **Console logs** - Screenshot of the `[API]` messages
2. **Network tab** - Screenshot of the failed `/fnol` request
3. **Error message** - The exact error from the Response tab

## Quick Checklist

- [ ] Logged in successfully (see email in navbar)
- [ ] Browser console open (F12 → Console)
- [ ] Console shows `[API]` log messages
- [ ] `.env` file has correct values
- [ ] Tried logging out and back in
- [ ] Cleared browser cache

## Most Likely Fix

Based on the error "Failed to submit claim", the most common cause is:

**User not properly authenticated after login**

**Quick Fix**:
1. Open browser console
2. Logout
3. Login again
4. Watch console for `[API] Token added to request`
5. Try submitting claim

The enhanced logging will show exactly where it's failing!
