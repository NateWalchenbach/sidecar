import React, { createContext, useContext, useEffect, useState } from "react";
import { Session, User, AuthChangeEvent } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import * as Linking from "expo-linking";
import {
  getUserVerificationStatus,
  UserVerificationStatus,
} from "../utils/userVerification";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  verificationStatus: UserVerificationStatus;
  signUp: (
    email: string,
    password: string,
    fullName?: string
  ) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Calculate verification status whenever user changes
  const verificationStatus = getUserVerificationStatus(user);

  useEffect(() => {
    // Handle deep linking for OAuth callbacks
    const handleDeepLink = async (url: string) => {
      console.log("Deep link received:", url);

      // Check if this is an auth callback
      if (url.includes("/auth/callback")) {
        const urlParams = new URL(url);
        const access_token = urlParams.searchParams.get("access_token");
        const refresh_token = urlParams.searchParams.get("refresh_token");

        if (access_token && refresh_token) {
          console.log("Setting session from OAuth callback");
          const { data, error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });

          if (error) {
            console.error("Error setting session from OAuth:", error);
          } else {
            console.log("OAuth session set successfully:", data);
          }
        }
      }
    };

    // Listen for deep links
    const linkingSubscription = Linking.addEventListener("url", ({ url }) => {
      handleDeepLink(url);
    });

    // Check if app was opened with a deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink(url);
      }
    });

    // Get initial session
    const getInitialSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    };

    getInitialSession();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event: AuthChangeEvent, session: Session | null) => {
        console.log("🔐 Auth state change:", {
          event,
          userEmail: session?.user?.email,
          hasSession: !!session,
          userId: session?.user?.id,
        });

        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Additional logging for sign out
        if (event === "SIGNED_OUT") {
          console.log("✅ User successfully signed out");
        } else if (event === "SIGNED_IN") {
          console.log("✅ User successfully signed in");
        }
      }
    );

    return () => {
      linkingSubscription?.remove();
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName?: string) => {
    try {
      console.log("SignUp attempt with:", { email, fullName });

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
          emailRedirectTo: "com.budgettracker.auth://auth/callback",
        },
      });

      console.log("SignUp response:", { data, error });

      if (error) {
        console.error("SignUp error:", error);
        return { error };
      }

      console.log("SignUp successful:", data.user);

      // If sign up is successful and user is confirmed, create profile
      if (data.user && data.user.email_confirmed_at) {
        console.log("User already confirmed, creating profile");
        await createUserProfile(data.user.id, fullName);
      } else {
        console.log("User needs email confirmation");
      }

      return { error: null };
    } catch (error) {
      console.error("SignUp catch error:", error);
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    } catch (error) {
      return { error };
    }
  };

  const signOut = async () => {
    try {
      console.log("Starting sign out process...");

      // Clear local session state immediately
      setSession(null);
      setUser(null);

      // Sign out from Supabase
      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error("Supabase sign out error:", error);
        return { error };
      }

      console.log("Sign out completed successfully");
      return { error: null };
    } catch (error) {
      console.error("Sign out catch error:", error);
      return { error };
    }
  };

  const createUserProfile = async (userId: string, fullName?: string) => {
    try {
      const { error } = await supabase.from("user_profiles").insert([
        {
          user_id: userId,
          full_name: fullName || null,
        },
      ]);

      if (error) {
        console.error("Error creating user profile:", error);
      }
    } catch (error) {
      console.error("Error creating user profile:", error);
    }
  };

  const value: AuthContextType = {
    session,
    user,
    loading,
    verificationStatus,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
