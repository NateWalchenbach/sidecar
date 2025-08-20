import "react-native-url-polyfill/auto";
import React, { useState, useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View, Text } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaProvider } from "react-native-safe-area-context";

import SplashScreen from "./src/screens/SplashScreen";
import Home from "./src/screens/Home/Home";
import HomeStack from "./src/navigation/AppNavigator";
import InsightsScreen from "./src/screens/Insights/InsightsScreen";
import ProfileScreen from "./src/screens/Profile/ProfileScreen";
import AllBudgetCategoriesScreen from "./src/screens/Categories/AllBudgetCategoriesScreen";
import TransactionsScreen from "./src/screens/Transactions/TransactionsScreen";

// Import authentication components
import { AuthProvider } from "./src/contexts/AuthContext";
import { AuthWrapper } from "./src/screens/Auth/AuthWrapper";

// Define styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

const Tab = createBottomTabNavigator();

export default function App() {
  // DEV instrumentation to locate raw string children causing
  // "Text strings must be rendered in a <Text> component".
  if (__DEV__) {
    // Only install once
    // @ts-ignore
    if (!global.__RAW_TEXT_GUARD_INSTALLED__) {
      // @ts-ignore
      global.__RAW_TEXT_GUARD_INSTALLED__ = true;
      const originalCreateElement = React.createElement;
      React.createElement = function (
        type: any,
        props: any,
        ...children: any[]
      ) {
        try {
          if (children && children.length) {
            const hasRaw = children.some(
              (c) => typeof c === "string" && c.trim().length > 0
            );
            if (hasRaw && type !== Text) {
              const preview = children
                .filter((c) => typeof c === "string")
                .slice(0, 2)
                .map((s) => (s as string).trim().slice(0, 60))
                .join(" | ");
              // eslint-disable-next-line no-console
              console.warn(
                `[RAW-STRING] Detected plain string child outside <Text> in <${
                  typeof type === "string" ? type : type?.name || "Unknown"
                }> : ${preview}`
              );
            }
          }
        } catch {}
        return originalCreateElement(type, props, ...children);
      } as any;
    }
  }
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  if (showSplash) {
    return (
      <SafeAreaProvider>
        <View style={styles.container}>
          <StatusBar style="light" />
          <SplashScreen />
        </View>
      </SafeAreaProvider>
    );
  }

  // Create a custom dark theme
  const DarkTheme = {
    ...DefaultTheme,
    dark: true,
    colors: {
      ...DefaultTheme.colors,
      primary: "#FFB86B",
      background: "#18192b",
      card: "#232345",
      text: "#ffffff",
      border: "rgba(255, 255, 255, 0.05)",
      notification: "#FF8080",
    },
  };

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <AuthWrapper>
          <NavigationContainer theme={DarkTheme}>
            <StatusBar style="light" />
            <Tab.Navigator
              screenOptions={({ route }) => ({
                tabBarIcon: ({ focused, color, size }) => {
                  let iconName: any;

                  if (route.name === "Home") {
                    iconName = focused ? "home" : "home-outline";
                  } else if (route.name === "Transactions") {
                    iconName = focused ? "list" : "list-outline";
                  } else if (route.name === "AllBudgets") {
                    iconName = focused ? "albums" : "albums-outline";
                  } else if (route.name === "Insights") {
                    iconName = focused ? "bar-chart" : "bar-chart-outline";
                  } else if (route.name === "Profile") {
                    iconName = focused ? "person" : "person-outline";
                  }

                  return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: "#FFB86B", // Updated to match theme's accent color
                tabBarInactiveTintColor: "#cac9df", // Light gray for inactive tabs
                tabBarStyle: {
                  backgroundColor: "#18192b", // Dark background
                  borderTopWidth: 1,
                  borderTopColor: "rgba(255, 255, 255, 0.05)",
                  paddingBottom: 8,
                  paddingTop: 8,
                  height: 64,
                  elevation: 10,
                  shadowColor: "#000",
                  shadowOffset: { width: 0, height: -3 },
                  shadowOpacity: 0.2,
                  shadowRadius: 4,
                },
                tabBarLabelStyle: {
                  fontSize: 12,
                  fontWeight: "500",
                  marginBottom: 3,
                },
                headerShown: false,
              })}
            >
              <Tab.Screen
                name="Home"
                component={HomeStack}
                options={{
                  tabBarLabel: "Budget",
                }}
              />
              <Tab.Screen
                name="Transactions"
                component={TransactionsScreen}
                options={{
                  tabBarLabel: "Transactions",
                }}
              />
              <Tab.Screen
                name="AllBudgets"
                component={AllBudgetCategoriesScreen}
                options={{
                  tabBarLabel: "Categories",
                }}
              />
              <Tab.Screen
                name="Insights"
                component={InsightsScreen}
                options={{
                  tabBarLabel: "Insights",
                }}
              />
              <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                  tabBarLabel: "Account",
                }}
              />
            </Tab.Navigator>
          </NavigationContainer>
        </AuthWrapper>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
