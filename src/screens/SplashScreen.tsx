import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

const SplashScreen = () => {
  return (
    <LinearGradient colors={["#18192b", "#2c1a23"]} style={styles.container}>
      <View style={styles.content}>
        {/* Logo placeholder */}
        <View style={styles.logo}>
          <Text style={styles.logoText}>$</Text>
        </View>

        {/* Title */}
        <Text style={styles.title}>SideCar</Text>

        {/* Subtitle */}
        <Text style={styles.subtitle}>
          Your personalized AI budget tool riding shotgun.
        </Text>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
  },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#18192b",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
  },
  logoText: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FFB86B",
  },
  title: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#FFB86B",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    letterSpacing: 2,
    color: "white",
    marginBottom: 32,
    textAlign: "center",
  },
});

export default SplashScreen;
