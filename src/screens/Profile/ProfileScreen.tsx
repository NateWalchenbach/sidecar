import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Platform,
  Alert,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { emit } from "../../lib/eventBus";
import { useAuth } from "../../contexts/AuthContext";
import { getVerificationStatusMessage } from "../../utils/userVerification";

// Define bank account data
const bankAccounts = [
  {
    id: "1",
    bankName: "Chase Bank",
    accountType: "Checking",
    accountNumber: "****5678",
    balance: 24098.0,
  },
  {
    id: "2",
    bankName: "Bank of America",
    accountType: "Savings",
    accountNumber: "****9012",
    balance: 15750.5,
  },
];

// Define ProfileItem props interface
interface ProfileItemProps {
  label: string;
  value: string;
  iconName: string;
}

// Profile item component
const ProfileItem: React.FC<ProfileItemProps> = ({
  label,
  value,
  iconName,
}) => (
  <View style={styles.profileItem}>
    <View style={styles.profileItemIconContainer}>
      <Ionicons name={iconName as any} size={20} color="#FFB86B" />
    </View>
    <View>
      <Text style={styles.profileItemLabel}>{label}</Text>
      <Text style={styles.profileItemValue}>{value}</Text>
    </View>
  </View>
);

const ProfileScreen = () => {
  const [activeSection, setActiveSection] = useState("profile");
  const [plaidStatus, setPlaidStatus] = useState<string | null>(null);
  const [plaidItems, setPlaidItems] = useState<any[]>([]);
  const [plaidLoading, setPlaidLoading] = useState(false);
  const [plaidSyncing, setPlaidSyncing] = useState(false);
  const [plaidError, setPlaidError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Get user from auth context
  const { user, signOut, verificationStatus } = useAuth();

  // Handle sign out
  const handleSignOut = () => {
    if (signingOut) return; // Prevent multiple sign out attempts

    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          try {
            setSigningOut(true);
            console.log("Attempting to sign out...");

            const { error } = await signOut();

            if (error) {
              console.error("Sign out error:", error);
              Alert.alert(
                "Sign Out Failed",
                error.message ||
                  "An error occurred while signing out. Please try again.",
                [{ text: "OK" }]
              );
            } else {
              console.log("Sign out successful");
              // Optional: Show success message (though user will be redirected)
            }
          } catch (error) {
            console.error("Sign out catch error:", error);
            Alert.alert(
              "Sign Out Failed",
              "An unexpected error occurred. Please try again.",
              [{ text: "OK" }]
            );
          } finally {
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  // Resolve API base for mobile (Android emulator vs iOS)
  const API_BASE = (() => {
    // @ts-ignore env via Expo
    const envBase =
      (globalThis as any).expo?.env?.EXPO_PUBLIC_API_BASE ||
      process.env.EXPO_PUBLIC_API_BASE;
    const isAndroid = Platform.OS === "android";
    return (
      envBase || (isAndroid ? "http://10.0.2.2:3001" : "http://localhost:3001")
    );
  })();

  async function refreshPlaidItems() {
    try {
      setPlaidLoading(true);
      const resp = await fetch(`${API_BASE}/api/plaid/items`);
      if (!resp.ok) {
        let body = "";
        try {
          body = await resp.text();
        } catch {}
        if (resp.status === 400 && body.includes("Plaid not configured")) {
          throw new Error(
            "Plaid not configured. Add PLAID_CLIENT_ID and PLAID_SECRET_SANDBOX to server .env then restart."
          );
        }
        throw new Error(`Items fetch failed: ${resp.status} ${body}`);
      }
      const data = await resp.json();
      setPlaidItems(data.items || []);
    } catch (e: any) {
      setPlaidError(e.message);
    } finally {
      setPlaidLoading(false);
    }
  }

  async function checkPlaidStatus() {
    try {
      const resp = await fetch(`${API_BASE}/api/plaid/status`);
      if (!resp.ok) {
        let body = "";
        try {
          body = await resp.text();
        } catch {}
        if (resp.status === 404) {
          throw new Error(
            "Status endpoint not found (server probably not running or outdated build). Restart backend: node server/server.js"
          );
        }
        throw new Error(`Status ${resp.status} ${body}`);
      }
      const data = await resp.json();
      setPlaidStatus(data.initialized ? `Plaid ${data.env}` : "Not configured");
    } catch (e: any) {
      setPlaidStatus(e.message || "Unavailable");
    }
  }

  async function sandboxLinkInstitution() {
    setPlaidError(null);
    setPlaidLoading(true);
    try {
      // 1. Get a sandbox public token
      const pubResp = await fetch(
        `${API_BASE}/api/plaid/sandbox/public-token`,
        { method: "POST", headers: { "Content-Type": "application/json" } }
      );
      if (!pubResp.ok) throw new Error("Sandbox public token failed");
      const { public_token } = await pubResp.json();
      // 2. Exchange it
      const exch = await fetch(`${API_BASE}/api/plaid/exchange-public-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ public_token, institution: "Sandbox Bank" }),
      });
      if (!exch.ok) throw new Error("Exchange failed");
      await exch.json();
      await refreshPlaidItems();
    } catch (e: any) {
      setPlaidError(e.message);
    } finally {
      setPlaidLoading(false);
    }
  }

  async function syncLatest() {
    setPlaidError(null);
    setPlaidSyncing(true);
    try {
      const resp = await fetch(`${API_BASE}/api/plaid/sync-latest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 30 }),
      });
      if (!resp.ok) throw new Error(`Sync failed: ${resp.status}`);
      const data = await resp.json();
      // Optionally could push these into a global store; for now just log
      console.log(
        "Plaid sync added",
        data.added,
        "transactions (skipped",
        data.skippedDuplicates,
        ")"
      );
      if (data.transactions?.length) {
        emit("plaid-sync", { transactions: data.transactions });
      }
    } catch (e: any) {
      setPlaidError(e.message);
    } finally {
      setPlaidSyncing(false);
    }
  }

  React.useEffect(() => {
    checkPlaidStatus();
    refreshPlaidItems();
  }, []);

  // Menu items for navigation
  const menuItems = [
    { id: "profile", label: "My Profile", iconName: "person" },
    { id: "settings", label: "Settings", iconName: "settings" },
    { id: "cards", label: "Payment Methods", iconName: "card" },
    { id: "records", label: "Transaction History", iconName: "home" },
  ];

  // Render content based on active section

  const renderSectionContent = () => {
    switch (activeSection) {
      case "settings":
        return (
          <View style={styles.contentContainer}>
            {/* Settings Menu */}
            <View style={styles.settingsGroup}>
              <TouchableOpacity style={styles.settingsItem}>
                <View style={styles.settingsItemLeft}>
                  <View style={styles.settingsIconContainer}>
                    <Ionicons name="person-outline" size={20} color="#FFB86B" />
                  </View>
                  <View>
                    <Text style={styles.settingsItemTitle}>
                      Profile Settings
                    </Text>
                    <Text style={styles.settingsItemSubtitle}>
                      Update your personal information
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#cac9df" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.settingsItem}>
                <View style={styles.settingsItemLeft}>
                  <View style={styles.settingsIconContainer}>
                    <Ionicons
                      name="business-outline"
                      size={20}
                      color="#FFB86B"
                    />
                  </View>
                  <View>
                    <Text style={styles.settingsItemTitle}>Bank Accounts</Text>
                    <Text style={styles.settingsItemSubtitle}>
                      Manage your linked bank accounts
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#cac9df" />
              </TouchableOpacity>
              {plaidStatus && (
                <View style={{ paddingHorizontal: 16, paddingBottom: 12 }}>
                  <Text style={{ fontSize: 12, color: "#cac9df" }}>
                    Plaid: {plaidStatus}
                  </Text>
                </View>
              )}

              <TouchableOpacity style={styles.settingsItem}>
                <View style={styles.settingsItemLeft}>
                  <View style={styles.settingsIconContainer}>
                    <Ionicons name="card-outline" size={20} color="#FFB86B" />
                  </View>
                  <View>
                    <Text style={styles.settingsItemTitle}>
                      Cards & Payments
                    </Text>
                    <Text style={styles.settingsItemSubtitle}>
                      Manage your payment methods
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#cac9df" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.settingsItem}>
                <View style={styles.settingsItemLeft}>
                  <View style={styles.settingsIconContainer}>
                    <Ionicons
                      name="notifications-outline"
                      size={20}
                      color="#FFB86B"
                    />
                  </View>
                  <View>
                    <Text style={styles.settingsItemTitle}>Notifications</Text>
                    <Text style={styles.settingsItemSubtitle}>
                      Configure notification preferences
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#cac9df" />
              </TouchableOpacity>

              {/* Sign Out Button */}
              <TouchableOpacity
                style={[
                  styles.settingsItem,
                  {
                    borderTopWidth: 1,
                    borderTopColor: "#333",
                    marginTop: 16,
                    paddingTop: 16,
                    opacity: signingOut ? 0.5 : 1,
                  },
                ]}
                onPress={handleSignOut}
                disabled={signingOut}
              >
                <View style={styles.settingsItemLeft}>
                  <View style={styles.settingsIconContainer}>
                    {signingOut ? (
                      <ActivityIndicator size="small" color="#FF6B6B" />
                    ) : (
                      <Ionicons
                        name="log-out-outline"
                        size={20}
                        color="#FF6B6B"
                      />
                    )}
                  </View>
                  <View>
                    <Text
                      style={[styles.settingsItemTitle, { color: "#FF6B6B" }]}
                    >
                      {signingOut ? "Signing Out..." : "Sign Out"}
                    </Text>
                    <Text style={styles.settingsItemSubtitle}>
                      Sign out of your account
                    </Text>
                  </View>
                </View>
                {!signingOut && (
                  <Ionicons name="chevron-forward" size={20} color="#FF6B6B" />
                )}
              </TouchableOpacity>
            </View>

            {/* Plaid Linked Institutions Section */}
            <View style={styles.bankAccountsContainer}>
              <View style={styles.bankAccountsHeader}>
                <Text style={styles.bankAccountsTitle}>
                  Linked Institutions
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <TouchableOpacity
                    style={[styles.addButton, plaidLoading && { opacity: 0.5 }]}
                    disabled={plaidLoading}
                    onPress={sandboxLinkInstitution}
                  >
                    <Ionicons name="add" size={20} color="#FFB86B" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.addButton, plaidSyncing && { opacity: 0.5 }]}
                    disabled={plaidSyncing}
                    onPress={syncLatest}
                  >
                    <Ionicons name="refresh" size={20} color="#FFB86B" />
                  </TouchableOpacity>
                </View>
              </View>
              {plaidLoading && (
                <Text style={{ fontSize: 12, color: "#cac9df" }}>
                  Loading...
                </Text>
              )}
              {plaidError && (
                <Text style={{ fontSize: 12, color: "#ff6b6b" }}>
                  {plaidError}
                </Text>
              )}
              {!plaidLoading && !plaidItems.length && (
                <Text style={{ fontSize: 12, color: "#cac9df" }}>
                  No linked institutions yet. Tap + to create a sandbox one.
                </Text>
              )}
              {plaidItems.map((item) => (
                <View key={item.item_id} style={styles.bankAccountItem}>
                  <View style={styles.bankAccountItemHeader}>
                    <View style={styles.bankAccountItemLeft}>
                      <Ionicons name="business" size={20} color="#FFB86B" />
                      <Text style={styles.bankAccountName}>
                        {item.institution || "Sandbox Institution"}
                      </Text>
                    </View>
                    <Text style={styles.bankAccountBalance}>
                      {new Date(item.addedAt).toLocaleDateString()}
                    </Text>
                  </View>
                  <View style={styles.bankAccountItemFooter}>
                    <Text style={styles.bankAccountType}>Item ID</Text>
                    <Text style={styles.bankAccountNumber}>{item.item_id}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        );

      case "records":
        return (
          <View style={styles.contentContainer}>
            {[1, 2, 3, 4, 5].map((i) => (
              <TouchableOpacity key={i} style={styles.transactionItem}>
                <View style={styles.transactionItemLeft}>
                  <View style={styles.transactionIconContainer}>
                    <Ionicons name="wallet-outline" size={20} color="#FFB86B" />
                  </View>
                  <View>
                    <Text style={styles.transactionTitle}>
                      Transaction #{i}
                    </Text>
                    <Text style={styles.transactionDate}>
                      Aug {10 + i}, 2025
                    </Text>
                  </View>
                </View>
                <Text style={styles.transactionAmount}>-$143.00</Text>
              </TouchableOpacity>
            ))}
          </View>
        );

      default:
        return (
          <View style={styles.profileContainer}>
            <ProfileItem
              label="Name"
              value={
                user?.user_metadata?.full_name ||
                user?.email?.split("@")[0] ||
                "User"
              }
              iconName="person-outline"
            />
            <ProfileItem
              label="Phone"
              value={user?.phone || user?.user_metadata?.phone || "Not set"}
              iconName="call-outline"
            />
            <ProfileItem
              label="Email"
              value={user?.email || "Not available"}
              iconName="mail-outline"
            />
            <ProfileItem
              label="Verification Status"
              value={getVerificationStatusMessage(user)}
              iconName={
                verificationStatus.isVerified
                  ? "checkmark-circle-outline"
                  : "warning-outline"
              }
            />
          </View>
        );
    }
  };

  return (
    <>
      <ScrollView style={styles.container}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.profileHeaderContent}>
            <View style={styles.avatarSection}>
              <Image
                source={{
                  uri:
                    user?.user_metadata?.avatar_url ||
                    `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      user?.user_metadata?.full_name ||
                        user?.email?.split("@")[0] ||
                        "User"
                    )}&background=FFB86B&color=18192b`,
                }}
                style={styles.avatarImage}
              />
              <TouchableOpacity style={styles.avatarEditButton}>
                <Ionicons
                  name="cloud-upload-outline"
                  size={12}
                  color="#18192b"
                />
              </TouchableOpacity>
            </View>
            <View>
              <Text style={styles.profileName}>
                {user?.user_metadata?.full_name ||
                  user?.email?.split("@")[0] ||
                  "User"}
              </Text>
              <Text style={styles.profileStatus}>Premium Member</Text>
            </View>
          </View>
        </View>

        {/* Navigation Menu */}
        <View style={styles.menuGrid}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.menuButton,
                activeSection === item.id && styles.menuButtonActive,
              ]}
              onPress={() => setActiveSection(item.id)}
            >
              <Ionicons
                name={item.iconName as any}
                size={20}
                color={activeSection === item.id ? "#18192b" : "#cac9df"}
              />
              <Text
                style={[
                  styles.menuButtonText,
                  activeSection === item.id && styles.menuButtonTextActive,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Content Area */}
        <View style={styles.contentWrapper}>{renderSectionContent()}</View>
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18192b",
  },
  profileHeader: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 24,
  },
  profileHeaderContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatarSection: {
    position: "relative",
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: "#FFB86B",
  },
  avatarEditButton: {
    position: "absolute",
    bottom: -4,
    right: -4,
    backgroundColor: "#FFB86B",
    borderRadius: 12,
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  profileName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginBottom: 4,
  },
  profileStatus: {
    fontSize: 14,
    color: "#cac9df",
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  menuButton: {
    flexBasis: "48%",
    backgroundColor: "#2a2a4e",
    borderRadius: 12,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  menuButtonActive: {
    backgroundColor: "#FFB86B",
  },
  menuButtonText: {
    fontWeight: "500",
    color: "#cac9df",
  },
  menuButtonTextActive: {
    color: "#18192b",
  },
  contentWrapper: {
    backgroundColor: "#232345",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    marginTop: 8,
    flex: 1,
  },
  profileContainer: {
    backgroundColor: "#2a2a4e",
    borderRadius: 12,
    padding: 24,
    gap: 24,
  },
  profileItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 16,
  },
  profileItemIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 184, 107, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  profileItemLabel: {
    fontSize: 14,
    color: "#cac9df",
  },
  profileItemValue: {
    fontSize: 16,
    color: "white",
    fontWeight: "500",
  },
  contentContainer: {
    gap: 24,
  },
  settingsGroup: {
    backgroundColor: "#2a2a4e",
    borderRadius: 12,
    overflow: "hidden",
  },
  settingsItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(24, 25, 43, 0.2)",
  },
  settingsItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  settingsIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "rgba(255, 184, 107, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  settingsItemTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "white",
  },
  settingsItemSubtitle: {
    fontSize: 13,
    color: "#cac9df",
  },
  bankAccountsContainer: {
    backgroundColor: "#2a2a4e",
    borderRadius: 12,
    padding: 16,
  },
  bankAccountsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  bankAccountsTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "white",
  },
  addButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "rgba(255, 184, 107, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  bankAccountItem: {
    backgroundColor: "rgba(24, 25, 43, 0.2)",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  bankAccountItemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  bankAccountItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bankAccountName: {
    fontSize: 16,
    fontWeight: "500",
    color: "white",
  },
  bankAccountBalance: {
    fontSize: 16,
    fontWeight: "500",
    color: "#FFB86B",
  },
  bankAccountItemFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  bankAccountType: {
    fontSize: 13,
    color: "#cac9df",
  },
  bankAccountNumber: {
    fontSize: 13,
    color: "#cac9df",
  },
  cardContainer: {
    marginBottom: 16,
  },
  cardGradient: {
    backgroundColor: "#2a2a4e",
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  cardContent: {
    padding: 24,
    position: "relative",
    zIndex: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  cardHeaderLabel: {
    fontSize: 14,
    color: "#cac9df",
  },
  cardHeaderValue: {
    fontSize: 22,
    fontWeight: "700",
    color: "white",
  },
  cardType: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#FFB86B",
  },
  cardFooter: {
    marginTop: 16,
    paddingTop: 16,
  },
  cardFooterLabel: {
    fontSize: 14,
    color: "#cac9df",
  },
  cardFooterValue: {
    fontSize: 16,
    color: "white",
  },
  addCardButton: {
    backgroundColor: "#FFB86B",
    borderRadius: 12,
    padding: 12,
    alignItems: "center",
  },
  addCardButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#18192b",
  },
  transactionItem: {
    backgroundColor: "#2a2a4e",
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  transactionItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  transactionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 184, 107, 0.1)",
    justifyContent: "center",
    alignItems: "center",
  },
  transactionTitle: {
    fontSize: 16,
    color: "white",
  },
  transactionDate: {
    fontSize: 14,
    color: "#cac9df",
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: "500",
    color: "#FFB86B",
  },
});

export default ProfileScreen;
