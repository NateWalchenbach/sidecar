import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { DEFAULT_BUDGETS } from "../../types/budget";
import { AVAILABLE_CATEGORIES } from "../../types/categories";
import { useTransactions } from "../../hooks/useTransactions";
import Card from "../../components/ui/card";

// Screen shows ALL categories that have a budget defined even if no spend yet.
const AllBudgetCategoriesScreen = () => {
  const navigation = useNavigation();
  const { transactions } = useTransactions();

  // Build map of spend (expenses only) by category id
  const spend: Record<string, number> = {};
  transactions.forEach((tx) => {
    if (tx.category && tx.amount < 0) {
      spend[tx.category] = (spend[tx.category] || 0) + Math.abs(tx.amount);
    }
  });

  const rows = DEFAULT_BUDGETS.map((b) => {
    const meta = AVAILABLE_CATEGORIES.find((c) => c.id === b.category);
    const spent = spend[b.category] || 0;
    const percent = b.amount > 0 ? Math.min((spent / b.amount) * 100, 999) : 0; // allow >100 display trimming later
    return {
      id: b.category,
      name: meta?.name || b.category,
      emoji: meta?.emoji || "💸",
      color: meta?.color || b.color || "#5142FC",
      budget: b.amount,
      spent,
      percent,
    };
  }).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Budget Categories</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("Categories" as never)}
          style={styles.switchBtn}
        >
          <Text style={styles.switchBtnText}>Active Spend</Text>
        </TouchableOpacity>
      </View>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Card
          gradient
          gradientColors={["#5142FC", "#4777C7"]}
          style={styles.summaryCard}
        >
          <Text style={styles.summaryTitle}>All Budgeted Categories</Text>
          <Text style={styles.summarySubtitle}>
            {rows.length} categories in your budget
          </Text>
        </Card>
        {rows.map((row) => {
          const pctLabel = `${Math.round(row.percent)}%`;
          const over = row.percent > 100;
          return (
            <Card
              key={row.id}
              style={styles.itemCard}
              glowColor={over ? "#EF4444" : undefined}
            >
              <View style={styles.itemHeader}>
                <View style={styles.itemLeft}>
                  <Text style={styles.itemEmoji}>{row.emoji}</Text>
                  <Text style={styles.itemName}>{row.name}</Text>
                </View>
                <Text style={[styles.badge, { backgroundColor: row.color }]}>
                  {pctLabel}
                </Text>
              </View>
              <View style={styles.amountRow}>
                <Text style={styles.amountSpent}>
                  ${row.spent.toLocaleString()}
                </Text>
                <Text style={styles.amountBudget}>
                  {" "}
                  / ${row.budget.toLocaleString()}
                </Text>
              </View>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(row.percent, 100)}%`,
                      backgroundColor: over ? "#EF4444" : row.color,
                    },
                  ]}
                />
              </View>
              {over && (
                <Text style={styles.overText}>
                  Over budget by $
                  {Math.abs(row.spent - row.budget).toLocaleString()}
                </Text>
              )}
            </Card>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#18192b" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  backBtn: { padding: 8 },
  headerTitle: { color: "white", fontSize: 20, fontWeight: "bold" },
  scrollContent: { padding: 16, paddingBottom: 40 },
  summaryCard: { marginBottom: 20 },
  summaryTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  summarySubtitle: { color: "rgba(255,255,255,0.7)", fontSize: 14 },
  itemCard: { marginBottom: 14 },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  itemLeft: { flexDirection: "row", alignItems: "center" },
  itemEmoji: { fontSize: 20, marginRight: 10 },
  itemName: { color: "white", fontSize: 16, fontWeight: "600" },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  amountRow: { flexDirection: "row", alignItems: "baseline", marginBottom: 6 },
  amountSpent: { color: "white", fontSize: 18, fontWeight: "bold" },
  amountBudget: { color: "rgba(255,255,255,0.7)", fontSize: 14 },
  progressBar: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 4,
  },
  progressFill: { height: "100%", borderRadius: 4 },
  overText: { marginTop: 6, color: "#EF4444", fontSize: 12, fontWeight: "500" },
  switchBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: "#30324a",
    borderRadius: 8,
  },
  switchBtnText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});

export default AllBudgetCategoriesScreen;
