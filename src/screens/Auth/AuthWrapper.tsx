import React, { useState } from "react";
import { View, ActivityIndicator, Text } from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import { SignInScreen, SignUpScreen } from "./AuthScreens";

interface AuthWrapperProps {
  children: React.ReactNode;
}

export const AuthWrapper: React.FC<AuthWrapperProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f8f9fa",
        }}
      >
        <ActivityIndicator size="large" color="#007AFF" />
        <Text
          style={{
            marginTop: 16,
            fontSize: 16,
            color: "#666",
            fontWeight: "500",
          }}
        >
          Loading...
        </Text>
      </View>
    );
  }

  if (!user) {
    if (authMode === "signup") {
      return <SignUpScreen onNavigateToSignIn={() => setAuthMode("signin")} />;
    }

    return <SignInScreen onNavigateToSignUp={() => setAuthMode("signup")} />;
  }

  return <>{children}</>;
};
