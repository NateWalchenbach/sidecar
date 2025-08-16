import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTransactions } from "../../hooks/useTransactions";
import { AVAILABLE_CATEGORIES } from "../../types/categories";
import { Budget, DEFAULT_BUDGETS } from "../../types/budget";
import Card from "../../components/ui/card";
import { useNavigation } from "@react-navigation/native";

const windowWidth = Dimensions.get("window").width;

const CategoriesScreen = () => {
  const navigation = useNavigation();
  const { transactions } = useTransactions();
  const [error, setError] = useState<string | null>(null);
  const [categoriesWithSpending, setCategoriesWithSpending] = useState<
    Array<{
      id: string;
      name: string;
      emoji: string;
      color: string;
      spent: number;
      budget: number;
      percentage: number;
    }>
  >([]);

  useEffect(() => {
    try {
      if (!transactions || !transactions.length) {
        setCategoriesWithSpending([]);
        return;
      }
      // Align logic with Home screen CategoriesBar:
      // 1. Consider only expenses (negative amounts) for spending.
      // 2. Show only categories that have at least one expense (NOT all budgeted categories).
      // 3. If category has a budget: percentage = spent / budget (capped 100 for display)
      //    Else: percentage = share of total expenses.
      // 4. Display actual budget amount if present, otherwise omit the "of X" by using spent as budget placeholder.

      const expensesByCategory = transactions.reduce((acc, tx) => {
        if (!tx?.category) return acc;
        if (tx.amount < 0) {
          const amt = Math.abs(tx.amount);
          acc[tx.category] = (acc[tx.category] || 0) + amt;
        }
        return acc;
      }, {} as Record<string, number>);

      const totalExpensesAbs = Object.values(expensesByCategory).reduce(
        (a, b) => a + b,
        0
      );

      const categoriesData = AVAILABLE_CATEGORIES.filter(
        (c) => expensesByCategory[c.id] > 0
      )
        .map((c) => {
          const spent = expensesByCategory[c.id] || 0;
          const budgetAmount =
            DEFAULT_BUDGETS.find((b) => b.category === c.id)?.amount || 0;
          const percentBudget =
            budgetAmount > 0
              ? Math.min((spent / budgetAmount) * 100, 100)
              : null;
          const share =
            !budgetAmount && totalExpensesAbs
              ? (spent / totalExpensesAbs) * 100
              : null;
          const percentage = percentBudget ?? share ?? 0;
          return {
            id: c.id,
            name: c.name,
            emoji: c.emoji,
            color: c.color,
            spent,
            budget: budgetAmount || spent, // placeholder to keep layout consistent
            percentage,
          };
        })
        .sort((a, b) => b.spent - a.spent);

      setCategoriesWithSpending(categoriesData);
      setError(null);
    } catch (err) {
      console.error("Error processing categories (aligned logic)", err);
      setError("There was an error loading categories. Please try again.");
      setCategoriesWithSpending([]);
    }
  }, [transactions]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Categories</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate("AllBudgetCategories" as never)}
          style={styles.switchButton}
        >
          <Text style={styles.switchButtonText}>All Budget</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.summarySection}>
          <Card gradient gradientColors={["#5142FC", "#4777C7"]}>
            <Text style={styles.summaryTitle}>Spending by Category</Text>
            <Text style={styles.summarySubtitle}>
              {categoriesWithSpending.length} categories with transactions
            </Text>
          </Card>
        </View>

        <View style={styles.categoriesGrid}>
          {categoriesWithSpending.map((category) => (
            <Card
              key={category.id}
              style={styles.categoryCard}
              glowColor={
                category.spent > category.budget ? "#EF4444" : undefined
              }
            >
              <View style={styles.categoryHeader}>
                <View style={styles.categoryLeft}>
                  <Text style={styles.categoryEmoji}>{category.emoji}</Text>
                  <Text style={styles.categoryName}>{category.name}</Text>
                </View>
                <Text
                  style={[
                    styles.categoryBadge,
                    { backgroundColor: category.color },
                  ]}
                >
                  {category.percentage.toFixed(0)}%
                </Text>
              </View>

              <View style={styles.categoryDetails}>
                <Text style={styles.categoryAmount}>
                  ${category.spent.toLocaleString()}
                </Text>
                <Text style={styles.categoryBudget}>
                  of ${category.budget.toLocaleString()}
                </Text>
              </View>

              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${category.percentage}%`,
                      backgroundColor: category.color,
                    },
                  ]}
                />
              </View>
            </Card>
          ))}
        </View>

        {error ? (
          <View style={styles.emptyState}>
            <Ionicons name="alert-circle-outline" size={48} color="#FF8080" />
            <Text style={styles.emptyStateTitle}>Something Went Wrong</Text>
            <Text style={styles.emptyStateSubtitle}>{error}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => {
                setError(null);
                // Force re-run of the effect
                setCategoriesWithSpending([]);
              }}
            >
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : categoriesWithSpending.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="wallet-outline" size={48} color="#cac9df" />
            <Text style={styles.emptyStateTitle}>No Categories Yet</Text>
            <Text style={styles.emptyStateSubtitle}>
              Categories will appear here once you have transactions
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18192b",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  headerTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
  },
  backButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  summarySection: {
    marginBottom: 24,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
    marginBottom: 4,
  },
  summarySubtitle: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  categoriesGrid: {
    flexDirection: "column",
    gap: 12,
  },
  categoryCard: {
    marginBottom: 12,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  categoryLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryEmoji: {
    fontSize: 20,
    marginRight: 12,
  },
  categoryName: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    fontSize: 12,
    color: "white",
    fontWeight: "bold",
  },
  categoryDetails: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 8,
  },
  categoryAmount: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginRight: 4,
  },
  categoryBudget: {
    fontSize: 14,
    color: "rgba(255, 255, 255, 0.7)",
  },
  progressBar: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 4,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    marginTop: 48,
  },
  emptyStateTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    color: "#cac9df",
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 20,
    backgroundColor: "#5142FC",
    borderRadius: 8,
  },
  retryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  switchButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: "#30324a",
    borderRadius: 8,
  },
  switchButtonText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
});

export default CategoriesScreen;
