# Authentication Debugging Guide

## Issue: "Failed to submit claim" Error

This error occurs when the authentication token isn't being sent properly to the API.

## Quick Fixes to Try

### Fix 1: Check Browser Console (MOST LIKELY ISSUE)

1. Open the app at http://localhost:3001
2. Press `F12` to open Developer Tools
3. Click the "Console" tab
4. Look for errors related to:
   - `fetchAuthSession`
   - `Amplify`
   - `CORS`
   - `401 Unauthorized`

**Common Error Messages:**
- "Error getting auth token" - Amplify not configured properly
- "CORS error" - API Gateway CORS issue
- "Network error" - API endpoint issue

### Fix 2: Verify You're Logged In

1. After logging in, check if you see your email in the top-right corner
2. If not, try logging out and logging in again
3. Make sure you see the dashboard (not the login page)

### Fix 3: Clear Browser Cache

1. Press `Ctrl + Shift + Delete`
2. Clear "Cached images and files" and "Cookies"
3. Refresh the page
4. Login again

### Fix 4: Check Network Tab

1. Open Developer Tools (`F12`)
2. Click "Network" tab
3. Try submitting a claim
4. Look for the `/fnol` request
5. Click on it and check:
   - **Status**: Should be 200, not 401 or 500
   - **Headers**: Look for `Authorization: Bearer ...`
   - **Response**: Shows the actual error

## Manual Testing

### Test 1: Verify API is Working

Open a new terminal and run:

```bash
curl -X GET https://voz9bz81zl.execute-api.us-east-1.amazonaws.com/dev/claims
```

**Expected**: `{"message":"Unauthorized"}` (This is correct! It means API is working)

### Test 2: Get Cognito Token Manually

This is complex, but if nothing else works, we can get a token manually.

## Common Issues & Solutions

### Issue: "fetchAuthSession is not a function"

**Solution**: AWS Amplify v6 syntax. The code is correct, but make sure you're using Amplify v6.

### Issue: CORS Error

**Solution**:
1. API Gateway CORS is configured
2. But if you see CORS errors, the request isn't reaching the API
3. Check that the API endpoint in `.env` is correct

### Issue: Token Not Being Sent

**Solution**:
1. Check browser console for "Error getting auth token"
2. The interceptor might be failing silently
3. Add console.log to see if token is retrieved

## Browser Console Checks

Open Console (F12) and run these commands:

```javascript
// Check if Amplify is loaded
console.log(window.Amplify);

// Check current auth state
import { fetchAuthSession } from 'aws-amplify/auth';
fetchAuthSession().then(session => console.log(session));

// Check localStorage for Cognito tokens
console.log(localStorage);
```

## If Nothing Works - Alternative Test

### Manual API Test with Postman/cURL

1. Get a Cognito token first (complex process)
2. Or modify the Lambda function to temporarily allow unauthenticated requests
3. Test if the Lambda function itself works

## Enable Debug Mode

Add this to your browser console before submitting:

```javascript
localStorage.setItem('debug', 'true');
```

Then submit the claim and check console for detailed logs.

## Most Likely Cause

Based on the error, the most likely issues are:

1. **Authentication token not being retrieved** (80% probability)
   - Amplify v6 API might have issues
   - Session not established properly

2. **Token not being sent in correct format** (15% probability)
   - Should be `Authorization: Bearer <token>`

3. **Cognito User Pool configuration** (5% probability)
   - User Pool ID mismatch
   - Client ID mismatch

## Next Steps

1. **Check browser console** (F12 → Console tab) when you submit
2. **Share the error message** you see there
3. I can provide specific fix based on the error

## Quick Test Command

Run this in your browser console after logging in:

```javascript
fetch('https://voz9bz81zl.execute-api.us-east-1.amazonaws.com/dev/claims', {
  headers: {
    'Authorization': 'Bearer ' + (await import('aws-amplify/auth').then(m => m.fetchAuthSession())).tokens.idToken.toString()
  }
})
.then(r => r.json())
.then(console.log)
.catch(console.error);
```

This will show if authentication is working at all.
