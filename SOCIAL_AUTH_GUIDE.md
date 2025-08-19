# Social Authentication Setup Guide

Your app now has social authentication buttons integrated! Here's how to configure the OAuth providers in Supabase.

## ✅ What's Already Implemented

1. **Social Auth Buttons** - Google, Facebook, Apple login buttons added to sign-in/sign-up screens
2. **Deep Linking** - App configured to handle OAuth redirects (`com.budgettracker.auth://`)
3. **OAuth Flow** - Complete integration with Supabase Auth

## 🔧 Provider Setup Required

### Step 1: Configure Google OAuth

#### A. Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API or Google Identity API
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**

#### B. Create Web Application Credentials (for Supabase)

- **Application type**: Web application
- **Authorized JavaScript origins**: (leave empty for now)
- **Authorized redirect URIs**: `https://gquyucuxstyjttspckkf.supabase.co/auth/v1/callback`

Copy the **Client ID** and **Client Secret**.

#### C. Configure in Supabase

1. Go to your Supabase Dashboard
2. Navigate to **Authentication** → **Providers**
3. Enable **Google** provider
4. Enter your **Client ID** and **Client Secret**
5. Click **Save**

### Step 2: Configure Facebook OAuth (Optional)

#### A. Facebook Developer Console

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app or select existing
3. Add **Facebook Login** product
4. Go to **Facebook Login** → **Settings**

#### B. Configure OAuth Settings

- **Valid OAuth Redirect URIs**: `https://gquyucuxstyjttspckkf.supabase.co/auth/v1/callback`

Copy the **App ID** and **App Secret**.

#### C. Configure in Supabase

1. In Supabase Dashboard → **Authentication** → **Providers**
2. Enable **Facebook** provider
3. Enter your **App ID** as Client ID and **App Secret** as Client Secret
4. Click **Save**

### Step 3: Configure Apple OAuth (Required for iOS App Store)

#### A. Apple Developer Console

1. Go to [Apple Developer](https://developer.apple.com/)
2. Navigate to **Certificates, Identifiers & Profiles**
3. Create a **Services ID** for Sign in with Apple
4. Configure domains and redirect URLs

#### B. Configure OAuth Settings

- **Domains and Subdomains**: `gquyucuxstyjttspckkf.supabase.co`
- **Return URLs**: `https://gquyucuxstyjttspckkf.supabase.co/auth/v1/callback`

#### C. Configure in Supabase

1. In Supabase Dashboard → **Authentication** → **Providers**
2. Enable **Apple** provider
3. Enter your **Services ID**, **Team ID**, **Key ID**, and **Private Key**
4. Click **Save**

## 🧪 Testing the Integration

### In Development (Expo Go)

1. Start your app: `npx expo start`
2. Navigate to sign-in screen
3. Tap a social login button
4. Should open web browser for OAuth flow
5. After authentication, should redirect back to app

### Production Build

For production apps, you'll need to:

1. Build a development build: `npx expo run:ios` or `npx expo run:android`
2. The OAuth flow will work more smoothly with custom URL schemes

## 📱 How It Works

1. **User taps social login button** → Opens web browser with provider's OAuth page
2. **User authenticates with provider** → Provider redirects to Supabase callback URL
3. **Supabase processes OAuth** → Creates user session and redirects to app deep link
4. **App receives deep link** → AuthContext processes the tokens and signs user in
5. **User is authenticated** → App shows main interface

## 🔒 Security Notes

- OAuth secrets are stored securely in Supabase (never in your app)
- Users' social account passwords are never sent to your app
- Supabase handles all OAuth security best practices
- Deep links are properly validated before processing

## 🎯 Current Status

Your app is **ready for social authentication** once you configure the providers in your Supabase dashboard. The code implementation is complete!

### Files Added/Modified:

- ✅ `src/components/SocialAuthButtons.tsx` - Social login buttons
- ✅ `src/contexts/AuthContext.tsx` - Deep linking handler
- ✅ `src/screens/Auth/AuthScreens.tsx` - Added social buttons to auth screens
- ✅ `app.json` - Added deep linking scheme

### Next Steps:

1. Configure Google OAuth in Google Cloud Console + Supabase
2. (Optional) Configure Facebook/Apple OAuth
3. Test the social login flow
4. Deploy and enjoy multi-provider authentication!

## 🚀 Quick Start (Google Only)

For fastest setup, just configure Google:

1. **Google Cloud Console**: Create OAuth 2.0 credentials
2. **Supabase Dashboard**: Enable Google provider with your credentials
3. **Test**: Tap "Google" button in your app

That's it! Your users can now sign in with Google.
