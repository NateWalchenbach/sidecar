import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
} from "react-native";
import { useTransactions } from "../../hooks/useTransactions";
import TransactionCard, {
  Transaction,
} from "../../components/ui/TransactionCard";
import { Ionicons } from "@expo/vector-icons";
import Card from "../../components/ui/card";

const TransactionsScreen: React.FC = () => {
  const {
    transactions,
    loading,
    progress,
    updateTransactionCategory,
    refreshTransactions,
  } = useTransactions();
  const [showAllTransactions, setShowAllTransactions] = useState(false);

  // Helper: sorted transactions (newest first) for grouping by date
  const sortedTransactions = React.useMemo(() => {
    const copy = [...transactions];
    copy.sort((a, b) => {
      // Dates stored like 'Sep 05, 2022'
      const da = new Date(a.date).getTime();
      const db = new Date(b.date).getTime();
      return db - da; // newest first
    });
    return copy;
  }, [transactions]);

  // Get the subset to show (recent vs all)
  const visibleTransactions = React.useMemo(
    () =>
      showAllTransactions
        ? sortedTransactions
        : sortedTransactions.slice(0, 20),
    [showAllTransactions, sortedTransactions]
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
    return groups;
  }, [visibleTransactions]);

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
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerSection}>
          <Text style={styles.title}>All Transactions</Text>
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={refreshTransactions}
          >
            <Ionicons name="refresh" size={24} color="#FFB86B" />
          </TouchableOpacity>
        </View>

        {/* Transactions Card */}
        <Card
          style={styles.transactionsCard}
          gradient
          gradientColors={["#232345", "#18192b"]}
        >
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>
              {showAllTransactions
                ? "All Transactions"
                : "Recent 20 Transactions"}
            </Text>
            {transactions.length > 20 && (
              <TouchableOpacity
                style={styles.seeAllButton}
                onPress={() => setShowAllTransactions((s) => !s)}
              >
                <Text style={styles.seeAllText}>
                  {showAllTransactions ? "Show Less" : "Show All"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {transactions.length === 0 ? (
            <Text style={styles.noTransactionsText}>No transactions found</Text>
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
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "#cac9df",
    fontSize: 16,
  },
  headerSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 10,
  },
  title: {
    color: "#FFB86B",
    fontSize: 24,
    fontWeight: "700",
  },
  refreshButton: {
    padding: 8,
  },
  transactionsCard: {
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "600",
  },
  seeAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "rgba(255, 184, 107, 0.1)",
    borderRadius: 6,
  },
  seeAllText: {
    color: "#FFB86B",
    fontSize: 12,
    fontWeight: "600",
  },
  noTransactionsText: {
    color: "#cac9df",
    fontSize: 14,
    textAlign: "center",
    paddingVertical: 20,
    fontStyle: "italic",
  },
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
  transactionWrapper: {
    marginBottom: 8,
  },
});

export default TransactionsScreen;
