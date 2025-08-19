# User Verification Guide

## How to Check if a User is Verified

Your app now has comprehensive user verification checking capabilities. Here's how to use them:

## 🔍 **1. Using the Auth Context**

The `AuthContext` now includes verification status that updates automatically:

```tsx
import { useAuth } from "../contexts/AuthContext";

function MyComponent() {
  const { user, verificationStatus } = useAuth();

  console.log("Is user verified?", verificationStatus.isVerified);
  console.log("Email verified?", verificationStatus.emailVerified);
  console.log("Has unverified email?", verificationStatus.hasUnverifiedEmail);
}
```

## 📊 **2. Verification Status Properties**

The `verificationStatus` object contains:

```typescript
interface UserVerificationStatus {
  isVerified: boolean; // Overall verification status
  emailVerified: boolean; // Email specifically verified
  phoneVerified: boolean; // Phone specifically verified (if using phone auth)
  verificationDate: string | null; // When verification occurred
  hasUnverifiedEmail: boolean; // User has email but it's not verified
  email?: string; // User's email address
  phone?: string; // User's phone number
}
```

## 🛠️ **3. Utility Functions**

Use the utility functions for specific checks:

```tsx
import {
  isUserEmailVerified,
  userNeedsEmailVerification,
  getVerificationStatusMessage,
} from "../utils/userVerification";

// Quick email verification check
if (isUserEmailVerified(user)) {
  // User's email is verified
}

// Check if user needs to verify email
if (userNeedsEmailVerification(user)) {
  // Show verification reminder
}

// Get human-readable status message
const statusMessage = getVerificationStatusMessage(user);
// Returns: "Email verified", "Email verification pending", etc.
```

## 🎨 **4. Ready-to-Use Components**

### Verification Status Banner

Shows a warning banner for unverified users:

```tsx
import { VerificationStatusBanner } from "../components/VerificationStatus";

function HomePage() {
  const handleResendEmail = async () => {
    // Logic to resend verification email
  };

  return (
    <View>
      <VerificationStatusBanner onResendEmail={handleResendEmail} />
      {/* Rest of your content */}
    </View>
  );
}
```

### Verification Status Indicator

Shows a small verification badge:

```tsx
import { VerificationStatusIndicator } from "../components/VerificationStatus";

function UserProfile() {
  return (
    <View>
      <Text>User Profile</Text>
      <VerificationStatusIndicator size="medium" showText={true} />
    </View>
  );
}
```

## 🔑 **5. How Supabase Tracks Verification**

Supabase automatically sets these fields when users verify:

- `email_confirmed_at`: Timestamp when email was verified
- `phone_confirmed_at`: Timestamp when phone was verified
- `created_at`: When user account was created

## 🎯 **6. Common Use Cases**

### Conditional Feature Access

```tsx
function ProtectedFeature() {
  const { verificationStatus } = useAuth();

  if (!verificationStatus.isVerified) {
    return <VerificationRequiredMessage />;
  }

  return <SecureFeature />;
}
```

### Navigation Logic

```tsx
function AppNavigator() {
  const { user, verificationStatus } = useAuth();

  if (user && !verificationStatus.isVerified) {
    return <VerificationScreen />;
  }

  return <MainApp />;
}
```

### Profile Screen Status

```tsx
function ProfileScreen() {
  const { user, verificationStatus } = useAuth();

  return (
    <View>
      <Text>Email: {user?.email}</Text>
      <VerificationStatusIndicator />

      {verificationStatus.hasUnverifiedEmail && (
        <Button title="Verify Email" onPress={resendVerification} />
      )}
    </View>
  );
}
```

## 🚦 **7. Testing Verification States**

### Test with Unverified User

1. Sign up with new email
2. Don't click verification link
3. User will have `email_confirmed_at: null`
4. `verificationStatus.isVerified` will be `false`

### Test with Verified User

1. Sign up with new email
2. Click verification link in email
3. User will have `email_confirmed_at: "2025-01-15T..."`
4. `verificationStatus.isVerified` will be `true`

## ⚙️ **8. Customizing Verification Requirements**

You can adjust what counts as "verified" by modifying the utility functions in `userVerification.ts`:

```typescript
// Example: Require both email AND phone verification
export const isUserFullyVerified = (user: User | null): boolean => {
  return isUserEmailVerified(user) && isUserPhoneVerified(user);
};
```

## 🎨 **9. UI/UX Best Practices**

1. **Show Clear Status**: Use the status indicator in user profiles
2. **Non-intrusive Reminders**: Use banners instead of blocking modals
3. **Easy Resend**: Provide one-click email resend functionality
4. **Progress Feedback**: Show verification steps clearly
5. **Graceful Degradation**: Don't block all features for unverified users

## 📱 **10. Real-time Updates**

The verification status updates automatically when:

- User signs in/out
- Email verification completes (via deep link)
- Session refreshes

No manual polling needed! The `AuthContext` handles everything automatically.

---

Your app now has complete verification tracking! Users will see appropriate messaging and you can conditionally show features based on their verification status.
