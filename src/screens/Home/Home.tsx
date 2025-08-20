import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ImageBackground,
  Image,
  Dimensions,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useTransactions } from "../../hooks/useTransactions";
import TransactionCard, {
  Transaction,
} from "../../components/ui/TransactionCard";
import { Budget, DEFAULT_BUDGETS } from "../../types/budget";
import Card from "../../components/ui/card";
import Button from "../../components/ui/button";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { AVAILABLE_CATEGORIES } from "../../types/categories";
import MobileSidebar from "../../components/ui/MobileSidebar";
import { PlaidLinkButton } from "../../components/PlaidLinkButton";
import { useAuth } from "../../contexts/AuthContext";

// Lightweight pure component for categories bar to avoid inline IIFE returning raw text nodes
const CategoriesBar = ({
  budgets,
  transactions,
}: {
  budgets: Budget[];
  transactions: Transaction[];
}) => {
  const expensesByCategory: Record<string, number> = {};
  transactions.forEach((tx) => {
    if (tx.category && tx.amount < 0) {
      expensesByCategory[tx.category] =
        (expensesByCategory[tx.category] || 0) + Math.abs(tx.amount);
    }
  });
  const totalExpensesAbs = Object.values(expensesByCategory).reduce(
    (a, b) => a + b,
    0
  );
  const usedCategories = AVAILABLE_CATEGORIES.filter(
    (c) => expensesByCategory[c.id] > 0
  ).sort((a, b) => expensesByCategory[b.id] - expensesByCategory[a.id]);
  if (!usedCategories.length) {
    return (
      <View style={styles.emptyCategories}>
        <Text style={styles.emptyCategoriesText}>
          No categorized expenses yet
        </Text>
      </View>
    );
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoryScrollContainer}
      contentContainerStyle={styles.categoryScrollContent}
    >
      {usedCategories.map((category) => {
        const spent = expensesByCategory[category.id] || 0;
        const budget = budgets.find((b) => b.category === category.id);
        const limit = budget?.amount;
        const percentBudget = limit
          ? Math.min((spent / limit) * 100, 100)
          : null;
        const share =
          !limit && totalExpensesAbs ? (spent / totalExpensesAbs) * 100 : null;
        const barPercent = percentBudget ?? share ?? 0;
        const percentLabel = percentBudget
          ? `${percentBudget.toFixed(0)}%`
          : `${share?.toFixed(0)}%`;
        return (
          <TouchableOpacity key={category.id} style={styles.categoryCard}>
            <View style={styles.categoryHeader}>
              <Text style={styles.categoryEmoji}>{category.emoji}</Text>
              <Text style={styles.categoryAmount}>
                ${spent.toLocaleString()}
              </Text>
            </View>
            <Text style={styles.categoryName}>{category.name}</Text>
            <View style={styles.categoryProgressContainer}>
              <View style={styles.categoryProgressBg}>
                <View
                  style={[
                    styles.categoryProgressFill,
                    {
                      width: `${Math.min(barPercent, 100)}%`,
                      backgroundColor: category.color,
                    },
                  ]}
                />
              </View>
              <Text style={styles.categoryPercentage}>{percentLabel}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const Home: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const [budgets, setBudgets] = useState<Budget[]>(DEFAULT_BUDGETS);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCompany, setNewCompany] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newDescription, setNewDescription] = useState("");

  const {
    transactions,
    loading,
    progress,
    updateTransactionCategory,
    addTransaction,
    refreshTransactions,
    isPlaidLinked,
  } = useTransactions();

  // Extract first name from user data
  const getFirstName = () => {
    if (user) {
      // Try to get name from user metadata first
      const fullName =
        user.user_metadata?.full_name || user.user_metadata?.name;
      if (fullName) {
        const firstName = fullName.split(" ")[0];
        return firstName;
      }

      // Fall back to extracting from email
      if (user.email) {
        const nameFromEmail = user.email.split("@")[0];
        // Clean up common patterns and capitalize
        const cleanName = nameFromEmail
          .replace(/[^a-zA-Z]/g, "") // Remove numbers and special chars
          .toLowerCase();
        return cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      }
    }
    return "there";
  };

  // Helper: Get today's date in the same format as transaction dates
  const getTodayString = () => {
    const today = new Date();
    return today.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  // Helper: Filter transactions for today only
  const todaysTransactions = React.useMemo(() => {
    const todayString = getTodayString();
    return transactions.filter((tx) => tx.date === todayString);
  }, [transactions]);

  // Helper: sorted transactions (newest first) for grouping by date
  const sortedTransactions = React.useMemo(() => {
    const copy = [...todaysTransactions];
    copy.sort((a, b) => {
      // Dates stored like 'Sep 05, 2022'
      const da = new Date(a.date).getTime();
      const db = new Date(b.date).getTime();
      return db - da; // newest first
    });
    return copy;
  }, [todaysTransactions]);

  // Dashboard only shows today's transactions
  const visibleTransactions = React.useMemo(
    () => sortedTransactions,
    [sortedTransactions]
  );

  // Group by date preserving order
  const groupedByDate = React.useMemo(() => {
    const groups: { date: string; items: typeof visibleTransactions }[] = [];
    const map = new Map<string, Transaction[]>();
    for (const tx of visibleTransactions) {
      if (!map.has(tx.date)) {
        map.set(tx.date, []);
      }
      map.get(tx.date)!.push(tx);
    }
    for (const [date, items] of map.entries()) {
      groups.push({ date, items });
    }
    // Debug log to help verify grouping density
    if (groups.length) {
      console.log(
        `🗂️ Grouped ${visibleTransactions.length} visible transactions into ${groups.length} date buckets`
      );
    }
    return groups;
  }, [visibleTransactions]);

  useEffect(() => {
    if (!transactions.length) return;

    // Update spent amounts in budgets
    const spentByCategory = transactions.reduce((acc, tx) => {
      if (!tx.category) return acc;
      // Only treat negative amounts (expenses) as spending toward budgets
      if (tx.amount < 0) {
        const amount = Math.abs(tx.amount);
        acc[tx.category] = (acc[tx.category] || 0) + amount;
      }
      return acc;
    }, {} as Record<string, number>);

    setBudgets((current) =>
      current.map((budget) => ({
        ...budget,
        spent: spentByCategory[budget.category] || 0,
      }))
    );
  }, [transactions]);

  // Calculate totals
  const totalIncome = transactions
    .filter((tx) => tx.amount > 0)
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalExpenses = transactions
    .filter((tx) => tx.amount < 0)
    .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

  const netAmount = totalIncome - totalExpenses;

  const handleAddTransaction = async () => {
    if (!newCompany.trim() || !newAmount.trim()) {
      Alert.alert("Error", "Please fill in company and amount");
      return;
    }

    const amount = parseFloat(newAmount);
    if (isNaN(amount)) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    await addTransaction({
      company: newCompany,
      amount: amount,
      description: newDescription,
    });

    // Reset form
    setNewCompany("");
    setNewAmount("");
    setNewDescription("");
    setShowAddModal(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>
            Loading transactions... ({progress.completed}/{progress.total})
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <MobileSidebar />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* App Title and Greeting */}
        <View style={styles.headerSection}>
          <Text style={styles.appTitle}>SideCar</Text>
          <Text style={styles.greetingText}>
            👋 Hey there, {getFirstName()}!
          </Text>
        </View>

        {/* Gradient Balance Card */}
        <View style={styles.balanceCardContainer}>
          <LinearGradient
            colors={["#5142FC", "#4777C7", "#51ADCF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.gradientCard}
            locations={[0, 0.5, 1]}
          >
            <View style={styles.balanceCardContent}>
              <Text style={styles.balanceLabel}>Available Balance</Text>
              <Text style={styles.balanceValue}>
                ${netAmount.toLocaleString()}
              </Text>

              <View style={styles.balanceDetails}>
                <View style={styles.balanceDetailItem}>
                  <Ionicons name="arrow-up-circle" size={18} color="#32CD32" />
                  <Text style={styles.balanceDetailLabel}>Income</Text>
                  <Text style={styles.balanceDetailValue}>
                    ${totalIncome.toLocaleString()}
                  </Text>
                </View>

                <View style={styles.balanceDetailItem}>
                  <Ionicons
                    name="arrow-down-circle"
                    size={18}
                    color="#FF6B6B"
                  />
                  <Text style={styles.balanceDetailLabel}>Expenses</Text>
                  <Text style={styles.balanceDetailValue}>
                    ${totalExpenses.toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Plaid Integration Section */}
        {!isPlaidLinked && (
          <View style={styles.plaidSection}>
            <Text style={styles.plaidSectionTitle}>Connect Your Bank</Text>
            <Text style={styles.plaidSectionDescription}>
              Link your bank account to automatically import transactions
            </Text>
            <PlaidLinkButton
              onSuccess={() => {
                Alert.alert(
                  "Success",
                  "Bank account linked! Syncing transactions...",
                  [{ text: "OK", onPress: () => refreshTransactions() }]
                );
              }}
              onError={(error) => {
                console.error("Plaid linking error:", error);
              }}
            />
          </View>
        )}

        {/* Add Transaction Button */}
        <TouchableOpacity
          style={styles.floatingAddButton}
          onPress={() => setShowAddModal(true)}
        >
          <Ionicons name="add" size={24} color="#18192b" />
        </TouchableOpacity>

        {/* Categories Horizontal Scroll */}
        <View style={styles.categoriesSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Categories</Text>
            <TouchableOpacity
              style={styles.seeAllButton}
              onPress={() => navigation.navigate("Categories")}
            >
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>
          {/**
           * Derive expense sums per category (only expenses). We'll compute percentage:
           *  - If a budget exists for that category: percent of budget used (capped 100)
           *  - Otherwise: share of total expenses across all categories
           */}
          <CategoriesBar budgets={budgets} transactions={transactions} />
          {/* Empty state handled inside IIFE above */}
        </View>

        {/* Budget Overview */}
        <Card
          style={styles.budgetCard}
          gradient
          gradientColors={["#232345", "#18192b"]}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Budget Overview</Text>
            <TouchableOpacity
              style={styles.seeAllButton}
              onPress={() => navigation.navigate("Categories")}
            >
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          {/* Filter budgets to only show those with transactions */}
          {budgets
            .filter((budget) =>
              transactions.some((tx) => tx.category === budget.category)
            )
            .slice(0, 3)
            .map((budget) => {
              const percentage =
                budget.amount > 0 ? (budget.spent / budget.amount) * 100 : 0;
              return (
                <View key={budget.category} style={styles.budgetItem}>
                  <View style={styles.budgetHeader}>
                    <View style={styles.budgetLeft}>
                      <Text style={styles.budgetEmoji}>{budget.emoji}</Text>
                      <Text style={styles.budgetCategory}>
                        {budget.category}
                      </Text>
                    </View>
                    <Text style={styles.budgetAmount}>
                      ${budget.spent.toLocaleString()} / $
                      {budget.amount.toLocaleString()}
                    </Text>
                  </View>
                  <View style={styles.progressBar}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(percentage, 100)}%`,
                          backgroundColor: budget.color,
                        },
                      ]}
                    />
                  </View>
                </View>
              );
            })}

          {/* Empty state if no budgets have transactions */}
          {!budgets.some((budget) =>
            transactions.some((tx) => tx.category === budget.category)
          ) && (
            <View style={styles.emptyBudgets}>
              <Text style={styles.emptyBudgetsText}>
                No budget items with transactions yet
              </Text>
            </View>
          )}
        </Card>

        {/* Recent Transactions */}
        <Card
          style={styles.transactionsCard}
          gradient
          gradientColors={["#232345", "#18192b"]}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Today's Transactions</Text>
          </View>

          {visibleTransactions.length === 0 ? (
            <Text style={styles.noTransactionsText}>No transactions today</Text>
          ) : (
            groupedByDate.map((group, idx) => (
              <View key={group.date} style={styles.dateGroup}>
                <Text
                  style={[styles.dateHeader, idx === 0 && { marginTop: 0 }]}
                >
                  {group.date}
                </Text>
                {group.items.map((transaction) => (
                  <View key={transaction.id} style={styles.transactionWrapper}>
                    <TransactionCard
                      transaction={transaction}
                      onUpdateCategory={updateTransactionCategory}
                    />
                  </View>
                ))}
              </View>
            ))
          )}
        </Card>
      </ScrollView>

      {/* Add Transaction Modal */}
      <Modal
        visible={showAddModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Transaction</Text>

            <TextInput
              style={styles.input}
              placeholder="Company name"
              placeholderTextColor="#666"
              value={newCompany}
              onChangeText={setNewCompany}
            />

            <TextInput
              style={styles.input}
              placeholder="Amount (negative for expense, positive for income)"
              placeholderTextColor="#666"
              value={newAmount}
              onChangeText={setNewAmount}
              keyboardType="numeric"
            />

            <TextInput
              style={styles.input}
              placeholder="Description (optional)"
              placeholderTextColor="#666"
              value={newDescription}
              onChangeText={setNewDescription}
            />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                onPress={() => setShowAddModal(false)}
                variant="secondary"
                style={styles.modalButton}
              />
              <Button
                title="Add"
                onPress={handleAddTransaction}
                variant="primary"
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18192b",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "white",
    fontSize: 16,
  },

  // Greeting Header
  greetingHeader: {
    paddingTop: 20,
    paddingBottom: 16,
  },
  welcomeText: {
    fontSize: 16,
    color: "#cac9df",
    marginBottom: 4,
  },
  nameText: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
  },

  // Balance Card with Gradient
  balanceCardContainer: {
    marginVertical: 16,
    borderRadius: 16,
    overflow: "hidden",
  },
  gradientCard: {
    borderRadius: 16,
    padding: 20,
  },
  balanceCardContent: {
    padding: 4,
  },
  balanceLabel: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
    marginBottom: 8,
  },
  balanceValue: {
    fontSize: 32,
    fontWeight: "bold",
    color: "white",
    marginBottom: 20,
  },
  balanceDetails: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.2)",
    paddingTop: 12,
  },
  balanceDetailItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  balanceDetailLabel: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 14,
    marginRight: 4,
  },
  balanceDetailValue: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },

  // Floating Add Button
  floatingAddButton: {
    position: "absolute",
    right: 16,
    top: 60,
    backgroundColor: "#FFB86B",
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },

  // Categories Section
  categoriesSection: {
    marginBottom: 24,
  },
  categoryScrollContainer: {
    flexGrow: 0,
    marginTop: 12,
  },
  categoryScrollContent: {
    paddingRight: 16,
  },
  categoryCard: {
    width: 130,
    height: 130,
    backgroundColor: "#232345",
    borderRadius: 16,
    padding: 12,
    marginRight: 12,
    justifyContent: "space-between",
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  categoryEmoji: {
    fontSize: 22,
    marginBottom: 4,
  },
  categoryAmount: {
    color: "#FFB86B",
    fontWeight: "600",
    fontSize: 14,
  },
  categoryName: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
    marginVertical: 8,
  },
  categoryProgressContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  categoryProgressBg: {
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 3,
    flex: 1,
    marginRight: 8,
  },
  categoryProgressFill: {
    height: "100%",
    borderRadius: 3,
  },
  categoryPercentage: {
    color: "#cac9df",
    fontSize: 12,
    width: 28,
  },
  emptyCategories: {
    height: 100,
    backgroundColor: "#232345",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    paddingHorizontal: 20,
  },
  emptyCategoriesText: {
    color: "#cac9df",
    fontSize: 16,
    textAlign: "center",
  },
  emptyBudgets: {
    height: 100,
    backgroundColor: "#232345",
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    paddingHorizontal: 20,
  },
  emptyBudgetsText: {
    color: "#cac9df",
    fontSize: 16,
    textAlign: "center",
  },

  // Section Headers
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "white",
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  seeAllButton: {
    padding: 4,
  },
  seeAllText: {
    color: "#FFB86B",
    fontSize: 14,
  },

  // Budget Section
  budgetCard: {
    marginBottom: 24,
  },
  budgetItem: {
    marginBottom: 16,
  },
  budgetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  budgetLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  budgetEmoji: {
    fontSize: 18,
    marginRight: 8,
  },
  budgetCategory: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  budgetAmount: {
    color: "#cac9df",
    fontSize: 14,
  },
  progressBar: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 4,
    marginBottom: 4,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },

  // Transactions
  transactionsCard: {
    marginBottom: 16,
  },
  transactionWrapper: {
    marginBottom: 12,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
  modalContent: {
    backgroundColor: "#232345",
    borderRadius: 16,
    padding: 24,
    width: "90%",
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "white",
    marginBottom: 20,
    textAlign: "center",
  },
  input: {
    backgroundColor: "#18192b",
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    color: "white",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 8,
  },
  modalButton: {
    flex: 1,
  },

  // Legacy styles kept for compatibility
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "white",
  },
  addButton: {
    backgroundColor: "#FFB86B",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: "#18192b",
    fontWeight: "600",
  },
  balanceCard: {
    marginBottom: 16,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  balanceItem: {
    alignItems: "center",
  },
  balanceAmount: {
    fontSize: 18,
    fontWeight: "bold",
  },
  income: {
    color: "#10B981",
  },
  expense: {
    color: "#EF4444",
  },
  // Date grouping styles
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    color: "#9ca3af",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  // Plaid section styles
  plaidSection: {
    backgroundColor: "#232345",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  plaidSectionTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "600",
    marginBottom: 8,
  },
  plaidSectionDescription: {
    color: "#cac9df",
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  // Header section styles (now scrollable)
  headerSection: {
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 20,
    paddingTop: 30, // Extra padding at top for spacing
  },
  appTitle: {
    color: "#FFB86B",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 4,
  },
  greetingText: {
    color: "#cac9df",
    fontSize: 16,
    fontWeight: "500",
  },
  noTransactionsText: {
    color: "#cac9df",
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 20,
    fontStyle: "italic",
  },
});

export default Home;
