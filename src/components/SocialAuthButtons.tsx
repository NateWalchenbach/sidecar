import React from "react";
import { View, TouchableOpacity, Text, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../lib/supabase";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

// Configure WebBrowser for OAuth
WebBrowser.maybeCompleteAuthSession();

interface SocialAuthButtonsProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export const SocialAuthButtons: React.FC<SocialAuthButtonsProps> = ({
  onSuccess,
  onError,
}) => {
  const handleGoogleSignIn = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: Linking.createURL("/auth/callback"),
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        console.error("Google sign in error:", error);
        onError?.(error.message);
        Alert.alert("Sign In Failed", error.message);
        return;
      }

      console.log("Google OAuth initiated:", data);
      // The OAuth flow will handle the redirect
    } catch (error) {
      console.error("Google sign in error:", error);
      onError?.((error as any)?.message || "Unknown error");
      Alert.alert("Sign In Failed", "Something went wrong");
    }
  };

  const handleFacebookSignIn = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "facebook",
        options: {
          redirectTo: Linking.createURL("/auth/callback"),
        },
      });

      if (error) {
        console.error("Facebook sign in error:", error);
        onError?.(error.message);
        Alert.alert("Sign In Failed", error.message);
        return;
      }

      console.log("Facebook OAuth initiated:", data);
    } catch (error) {
      console.error("Facebook sign in error:", error);
      onError?.((error as any)?.message || "Unknown error");
      Alert.alert("Sign In Failed", "Something went wrong");
    }
  };

  const handleAppleSignIn = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "apple",
        options: {
          redirectTo: Linking.createURL("/auth/callback"),
        },
      });

      if (error) {
        console.error("Apple sign in error:", error);
        onError?.(error.message);
        Alert.alert("Sign In Failed", error.message);
        return;
      }

      console.log("Apple OAuth initiated:", data);
    } catch (error) {
      console.error("Apple sign in error:", error);
      onError?.((error as any)?.message || "Unknown error");
      Alert.alert("Sign In Failed", "Something went wrong");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.dividerText}>Or continue with</Text>

      <View style={styles.socialButtonsContainer}>
        {/* Google Sign In */}
        <TouchableOpacity
          style={styles.socialButton}
          onPress={handleGoogleSignIn}
        >
          <Ionicons name="logo-google" size={20} color="#DB4437" />
          <Text style={styles.socialButtonText}>Google</Text>
        </TouchableOpacity>

        {/* Facebook Sign In */}
        <TouchableOpacity
          style={styles.socialButton}
          onPress={handleFacebookSignIn}
        >
          <Ionicons name="logo-facebook" size={20} color="#1877F2" />
          <Text style={styles.socialButtonText}>Facebook</Text>
        </TouchableOpacity>

        {/* Apple Sign In (iOS mainly) */}
        <TouchableOpacity
          style={styles.socialButton}
          onPress={handleAppleSignIn}
        >
          <Ionicons name="logo-apple" size={20} color="#000" />
          <Text style={styles.socialButtonText}>Apple</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
  },
  dividerText: {
    textAlign: "center",
    color: "#666",
    fontSize: 14,
    marginBottom: 16,
  },
  socialButtonsContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
  },
  socialButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  socialButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#333",
  },
});

export default SocialAuthButtons;
