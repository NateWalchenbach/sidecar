import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface MenuItem {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  route?: string;
}

const MENU_ITEMS: MenuItem[] = [
  { icon: "home", label: "Overview", route: "Home" },
  { icon: "wallet", label: "Budgets", route: "AllBudgets" },
  { icon: "bar-chart", label: "Insights", route: "Insights" },
  { icon: "card", label: "Cards" },
  { icon: "business", label: "Accounts" },
  { icon: "notifications", label: "Alerts" },
  { icon: "settings", label: "Settings" },
];

const SCREEN_WIDTH = Dimensions.get("window").width;
const SIDEBAR_WIDTH = Math.min(300, SCREEN_WIDTH * 0.82);
// Leave space for the main screen greeting/header so the sidebar does not cover it
const TOP_OFFSET = 120; // adjust as needed if header height changes

const MobileSidebar: React.FC = () => {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const translateX = React.useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayOpacity = React.useRef(new Animated.Value(0)).current;

  // Calculate safe top position for gear button (accounting for app header)
  const safeTop = Platform.OS === "ios" ? insets.top + 15 : 25;

  const openSidebar = () => {
    setOpen(true);
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start();
  };
  const closeSidebar = () => {
    Animated.parallel([
      Animated.timing(translateX, {
        toValue: -SIDEBAR_WIDTH,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => setOpen(false));
  };

  const handlePress = (item: MenuItem) => {
    if (item.route) {
      navigation.navigate(item.route as never);
    }
    closeSidebar();
  };

  return (
    <>
      {/* Toggle button (gear) */}
      <TouchableOpacity
        style={[styles.hamburger, { top: safeTop }]}
        onPress={openSidebar}
      >
        <Ionicons name="settings" size={24} color="#fff" />
      </TouchableOpacity>

      {open && (
        <Animated.View
          style={[styles.overlay, { opacity: overlayOpacity, top: TOP_OFFSET }]}
        >
          <TouchableOpacity
            style={styles.overlayTouchable}
            onPress={closeSidebar}
          />
        </Animated.View>
      )}

      <Animated.View
        style={[
          styles.sidebar,
          { transform: [{ translateX }], top: TOP_OFFSET },
        ]}
      >
        <View style={styles.headerRow}>
          <Text style={styles.brand}>Budget Tracker</Text>
          <TouchableOpacity onPress={closeSidebar}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
        <View style={styles.divider} />
        {MENU_ITEMS.map((item) => (
          <TouchableOpacity
            key={item.label}
            style={styles.menuItem}
            onPress={() => handlePress(item)}
          >
            <Ionicons
              name={item.icon}
              size={20}
              color="#FFB86B"
              style={styles.menuIcon}
            />
            <Text style={styles.menuLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </Animated.View>
    </>
  );
};

const styles = StyleSheet.create({
  hamburger: {
    position: "absolute",
    // top value is set dynamically based on safe area
    left: 16, // Back to left side
    zIndex: 30,
    backgroundColor: "#232345",
    padding: 10,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 8,
  },
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.40)",
    zIndex: 20,
  },
  overlayTouchable: { flex: 1 },
  sidebar: {
    position: "absolute",
    left: 0,
    bottom: 0,
    width: SIDEBAR_WIDTH,
    backgroundColor: "#18192b",
    paddingTop: 34,
    paddingHorizontal: 18,
    zIndex: 25,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    elevation: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  brand: { color: "#FFB86B", fontSize: 18, fontWeight: "700" },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginBottom: 12,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 10,
    paddingHorizontal: 6,
    marginBottom: 4,
  },
  menuIcon: { marginRight: 14 },
  menuLabel: { color: "#fff", fontSize: 15, fontWeight: "500" },
});

export default MobileSidebar;
