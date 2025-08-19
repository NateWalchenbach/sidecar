import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../contexts/AuthContext";
import { getVerificationStatusMessage } from "../utils/userVerification";

interface VerificationStatusBannerProps {
  onResendEmail?: () => void;
  style?: any;
}

export const VerificationStatusBanner: React.FC<
  VerificationStatusBannerProps
> = ({ onResendEmail, style }) => {
  const { user, verificationStatus } = useAuth();

  if (!user || verificationStatus.isVerified) {
    return null; // Don't show banner if user is verified or not logged in
  }

  return (
    <View style={[styles.banner, style]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="warning-outline" size={20} color="#FFB86B" />
        </View>

        <View style={styles.textContainer}>
          <Text style={styles.title}>Email Verification Required</Text>
          <Text style={styles.message}>
            Please check your email and click the verification link to activate
            your account.
          </Text>
        </View>

        {onResendEmail && (
          <TouchableOpacity style={styles.resendButton} onPress={onResendEmail}>
            <Text style={styles.resendText}>Resend</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

interface VerificationStatusIndicatorProps {
  size?: "small" | "medium" | "large";
  showText?: boolean;
}

export const VerificationStatusIndicator: React.FC<
  VerificationStatusIndicatorProps
> = ({ size = "medium", showText = true }) => {
  const { user, verificationStatus } = useAuth();

  if (!user) return null;

  const iconSizes = {
    small: 16,
    medium: 20,
    large: 24,
  };

  const iconSize = iconSizes[size];
  const isVerified = verificationStatus.isVerified;

  return (
    <View style={styles.indicator}>
      <Ionicons
        name={isVerified ? "checkmark-circle" : "warning"}
        size={iconSize}
        color={isVerified ? "#10B981" : "#F59E0B"}
        style={styles.indicatorIcon}
      />
      {showText && (
        <Text
          style={[
            styles.indicatorText,
            { color: isVerified ? "#10B981" : "#F59E0B" },
          ]}
        >
          {getVerificationStatusMessage(user)}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#F59E0B",
    borderRadius: 8,
    padding: 12,
    margin: 16,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconContainer: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: "600",
    color: "#92400E",
    marginBottom: 2,
  },
  message: {
    fontSize: 12,
    color: "#92400E",
    lineHeight: 16,
  },
  resendButton: {
    backgroundColor: "#F59E0B",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginLeft: 8,
  },
  resendText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "600",
  },
  indicator: {
    flexDirection: "row",
    alignItems: "center",
  },
  indicatorIcon: {
    marginRight: 4,
  },
  indicatorText: {
    fontSize: 12,
    fontWeight: "500",
  },
});

export default VerificationStatusBanner;
