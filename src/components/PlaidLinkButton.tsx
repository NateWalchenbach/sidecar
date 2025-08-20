import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Platform,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";

interface PlaidLinkButtonProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export const PlaidLinkButton: React.FC<PlaidLinkButtonProps> = ({
  onSuccess,
  onError,
}) => {
  const { user, session } = useAuth();
  const [loading, setLoading] = useState(false);

  function resolveApiBase() {
    const envBase =
      (globalThis as any).expo?.env?.EXPO_PUBLIC_API_BASE ||
      process.env.EXPO_PUBLIC_API_BASE;
    if (envBase) return envBase;

    // Try to derive the LAN host when running on a physical device via Expo
    let expoHost: string | undefined;
    try {
      const Constants = require("expo-constants").default;
      const debugHost =
        (Constants as any)?.expoGoConfig?.debuggerHost ||
        (Constants as any)?.manifest?.debuggerHost ||
        (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost;
      if (debugHost) {
        expoHost = debugHost.split(":")[0];
      }
    } catch {}

    if (expoHost && /^\d+\.\d+\.\d+\.\d+$/.test(expoHost)) {
      return `http://${expoHost}:3001`;
    }

    const isAndroid = Platform.OS === "android";
    return isAndroid ? "http://10.0.2.2:3001" : "http://localhost:3001";
  }

  const handleLinkAccount = async () => {
    if (!user?.id) {
      Alert.alert("Error", "Please sign in to link your bank account");
      return;
    }

    setLoading(true);

    try {
      const API_BASE = resolveApiBase();

      // Step 1: Create link token
      const linkResponse = await fetch(
        `${API_BASE}/api/plaid/create-link-token`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session?.access_token || ""}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: user.id,
          }),
        }
      );

      if (!linkResponse.ok) {
        throw new Error(`Failed to create link token: ${linkResponse.status}`);
      }

      const linkData = await linkResponse.json();

      if (linkData.link_token === "dev-mock-link-token") {
        // Development mode - simulate successful linking
        Alert.alert(
          "Development Mode",
          "Simulating Plaid account linking. In production, this would open the Plaid Link flow.",
          [
            {
              text: "Cancel",
              style: "cancel",
            },
            {
              text: "Simulate Link",
              onPress: async () => {
                try {
                  // Simulate exchanging public token
                  const exchangeResponse = await fetch(
                    `${API_BASE}/api/plaid/exchange-public-token`,
                    {
                      method: "POST",
                      headers: {
                        Authorization: `Bearer ${session?.access_token || ""}`,
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify({
                        public_token: "dev-mock-public-token",
                        institution: "Development Bank",
                        user_id: user.id,
                      }),
                    }
                  );

                  if (!exchangeResponse.ok) {
                    throw new Error(
                      `Failed to exchange token: ${exchangeResponse.status}`
                    );
                  }

                  const exchangeData = await exchangeResponse.json();
                  console.log("✅ Mock Plaid account linked:", exchangeData);

                  Alert.alert("Success", "Bank account linked successfully!");
                  onSuccess?.();
                } catch (error) {
                  console.error("❌ Error in mock linking:", error);
                  onError?.((error as Error).message);
                  Alert.alert("Error", "Failed to link bank account");
                }
              },
            },
          ]
        );
      } else {
        // Production mode - would integrate with react-native-plaid-link-sdk
        Alert.alert(
          "Production Mode",
          "This would open the Plaid Link SDK. For now, install react-native-plaid-link-sdk to enable real bank linking.",
          [
            {
              text: "OK",
              onPress: () => {
                onError?.("Plaid Link SDK not integrated yet");
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error("❌ Error linking Plaid account:", error);
      const errorMessage =
        (error as Error).message || "Failed to link bank account";
      onError?.(errorMessage);
      Alert.alert("Error", errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.button, loading && styles.buttonDisabled]}
      onPress={handleLinkAccount}
      disabled={loading || !user?.id}
    >
      <View style={styles.buttonContent}>
        {loading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <>
            <Text style={styles.buttonText}>🏦</Text>
            <Text style={styles.buttonText}>Link Bank Account</Text>
          </>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: "#007AFF",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    marginVertical: 8,
  },
  buttonDisabled: {
    backgroundColor: "#999",
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
