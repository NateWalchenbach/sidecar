import { User } from "@supabase/supabase-js";

/**
 * Utility functions for checking user verification status
 */

/**
 * Check if a user's email is verified
 * @param user - The Supabase user object
 * @returns boolean - true if email is verified, false otherwise
 */
export const isUserEmailVerified = (user: User | null): boolean => {
  if (!user) return false;

  // In Supabase, email_confirmed_at indicates email verification
  return !!user.email_confirmed_at;
};

/**
 * Check if a user's phone is verified (if using phone auth)
 * @param user - The Supabase user object
 * @returns boolean - true if phone is verified, false otherwise
 */
export const isUserPhoneVerified = (user: User | null): boolean => {
  if (!user) return false;

  // In Supabase, phone_confirmed_at indicates phone verification
  return !!user.phone_confirmed_at;
};

/**
 * Get user verification status summary
 * @param user - The Supabase user object
 * @returns object with verification details
 */
export const getUserVerificationStatus = (user: User | null) => {
  if (!user) {
    return {
      isVerified: false,
      emailVerified: false,
      phoneVerified: false,
      verificationDate: null,
      hasUnverifiedEmail: false,
    };
  }

  const emailVerified = isUserEmailVerified(user);
  const phoneVerified = isUserPhoneVerified(user);
  const isVerified = emailVerified || phoneVerified;

  return {
    isVerified,
    emailVerified,
    phoneVerified,
    verificationDate:
      user.email_confirmed_at || user.phone_confirmed_at || null,
    hasUnverifiedEmail: !!user.email && !emailVerified,
    email: user.email,
    phone: user.phone,
  };
};

/**
 * Check if user needs to verify their email
 * @param user - The Supabase user object
 * @returns boolean - true if user has unverified email, false otherwise
 */
export const userNeedsEmailVerification = (user: User | null): boolean => {
  if (!user || !user.email) return false;
  return !isUserEmailVerified(user);
};

/**
 * Format verification status for display
 * @param user - The Supabase user object
 * @returns string - Human readable verification status
 */
export const getVerificationStatusMessage = (user: User | null): string => {
  const status = getUserVerificationStatus(user);

  if (!user) return "Not signed in";

  if (status.emailVerified) {
    return "Email verified";
  }

  if (status.phoneVerified) {
    return "Phone verified";
  }

  if (status.hasUnverifiedEmail) {
    return "Email verification pending";
  }

  return "Verification required";
};

// Types for TypeScript
export interface UserVerificationStatus {
  isVerified: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  verificationDate: string | null;
  hasUnverifiedEmail: boolean;
  email?: string;
  phone?: string;
}
