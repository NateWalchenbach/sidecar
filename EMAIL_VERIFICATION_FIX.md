# Email Verification Redirect URL Fix

## The Issue

When users click the email verification link, Supabase tries to redirect to a localhost URL which doesn't work on mobile devices.

## The Solution

Configure proper redirect URLs in your Supabase dashboard and update the app configuration.

## Steps to Fix

### 1. Configure Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **URL Configuration**
3. Find the **Redirect URLs** section
4. Add these URLs to the allowed redirect URLs:
   ```
   com.budgettracker.auth://auth/callback
   exp://localhost:8081/--/auth/callback
   ```

### 2. For Development (Expo Go)

If you're testing with Expo Go during development, also add:

```
exp://192.168.1.XXX:8081/--/auth/callback
```

(Replace XXX with your actual IP address shown in Expo CLI)

### 3. Test the Email Verification

1. Sign up with a new email address
2. Check your email for the verification link
3. Click the verification link
4. The app should open and handle the verification automatically

## Alternative: Disable Email Confirmation (for testing only)

If you want to test without email verification temporarily:

1. Go to Supabase Dashboard → **Authentication** → **Settings**
2. Find **User Signups** section
3. Uncheck **Enable email confirmations**
4. Save the settings

**Note:** This is only recommended for development/testing. Always enable email confirmations for production.

## What Changed in the Code

The app now sends the proper redirect URL when signing up:

```typescript
emailRedirectTo: "com.budgettracker.auth://auth/callback";
```

This tells Supabase where to redirect the user after they click the email verification link.

## Verification Process

After configuring the redirect URLs:

1. Users sign up → Receive verification email
2. Click link in email → Opens your app automatically
3. App handles the authentication session → User is logged in

The deep link handling is already configured in your `AuthContext.tsx` file.
