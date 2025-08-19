# Supabase Email Configuration Checklist

## 1. Authentication Settings

- Go to Supabase Dashboard → Authentication → Settings
- Check "Enable email confirmations" is ON
- Verify "Confirm email" is enabled

## 2. Email Auth Settings

- Navigate to Authentication → Settings → Email Auth
- Confirm these settings:
  - ✅ Enable email confirmations: ON
  - ✅ Enable sign-ups: ON
  - ✅ Double confirm email changes: ON (optional)

## 3. Email Templates

- Go to Authentication → Email Templates
- Select "Confirm signup" template
- Paste your custom HTML template
- Save changes

## 4. SMTP Settings (if using custom SMTP)

- If you haven't set up custom SMTP, Supabase uses their default
- For production, you'll want to configure your own SMTP

## 5. Rate Limiting

- Check if you've hit any rate limits
- Supabase has daily email limits for free tier

## 6. Domain Configuration

- Ensure your app domain is properly configured
- Check redirect URLs are correct
