import React from "react";
import { View, StyleSheet, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  gradient?: boolean;
  gradientColors?: string[];
  glowColor?: string; // optional outer glow color
}

const Card: React.FC<CardProps> = ({
  children,
  style,
  gradient = false,
  gradientColors = ["#2a2a4e", "#18192b"],
  glowColor,
}) => {
  try {
    const glowStyle = glowColor
      ? {
          shadowColor: glowColor,
          shadowOpacity: 0.6,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 0 },
          elevation: 12,
          borderColor: glowColor + "55",
        }
      : null;

    if (gradient) {
      return (
        <View style={[styles.cardWrapper, glowStyle, style]}>
          <LinearGradient
            // @ts-ignore - The type definition is too strict but this works at runtime
            colors={gradientColors || ["#2a2a4e", "#18192b"]} // Fallback colors
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientBackground}
          >
            {children}
          </LinearGradient>
        </View>
      );
    }

    return <View style={[styles.card, glowStyle, style]}>{children}</View>;
  } catch (error) {
    console.error("Error in Card component:", error);
    // Fallback render in case of error
    return <View style={[styles.card, style]}>{children}</View>;
  }
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#141326",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  cardWrapper: {
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  gradientBackground: {
    padding: 16,
  },
});

export default Card;
