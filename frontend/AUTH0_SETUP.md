# Auth0 Setup Guide

## Step 1: Create Auth0 Account

1. Go to https://auth0.com and sign up for a free account
2. Choose your region (closest to you)

## Step 2: Create Application

1. In Auth0 Dashboard, go to **Applications** → **Applications**
2. Click **Create Application**
3. Name it "Portfolio Battle"
4. Choose **Single Page Web Applications**
5. Click **Create**

## Step 3: Configure Application

1. Go to **Settings** tab
2. Configure:
   - **Allowed Callback URLs**: `http://localhost:5173`
   - **Allowed Logout URLs**: `http://localhost:5173`
   - **Allowed Web Origins**: `http://localhost:5173`
3. Scroll down and click **Save Changes**

## Step 4: Enable GitHub Connection

1. Go to **Authentication** → **Social**
2. Click on **GitHub** (or click **Create Connection** if not visible)
3. Click **Applications** tab
4. Enable your "Portfolio Battle" application
5. Click **Save**

### If GitHub connection doesn't exist:

1. Click **Create Connection** → **Social**
2. Select **GitHub**
3. You'll need to create a GitHub OAuth App:
   - Go to GitHub → Settings → Developer settings → OAuth Apps
   - Create new OAuth App
   - Authorization callback URL: `https://YOUR_AUTH0_DOMAIN/login/callback`
   - Copy Client ID and Client Secret
4. Enter Client ID and Client Secret in Auth0
5. Save

## Step 5: Get Your Credentials

From your Auth0 Application settings, copy:
- **Domain** (e.g., `your-app.auth0.com`)
- **Client ID**

## Step 6: Configure Frontend

1. Open `frontend/.env` file
2. Add your Auth0 credentials:

```env
VITE_AUTH0_DOMAIN=your-app.auth0.com
VITE_AUTH0_CLIENT_ID=your-client-id
VITE_AUTH0_AUDIENCE=  # Leave empty for now, or use your API identifier if you create an API
```

## Step 7: Test

1. Start your frontend: `npm run dev`
2. Click "Login with GitHub"
3. You should be redirected to GitHub for authentication
4. After approval, you'll be redirected back to the app

## Troubleshooting

**"Invalid redirect_uri" error?**
- Make sure callback URL in Auth0 matches exactly: `http://localhost:5173`

**GitHub login not working?**
- Check GitHub OAuth App settings
- Verify callback URL in GitHub matches Auth0 domain

**Can't see GitHub option?**
- Make sure GitHub connection is enabled for your application in Auth0

