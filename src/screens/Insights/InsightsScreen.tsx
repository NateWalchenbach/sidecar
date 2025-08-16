import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface InsightCardProps {
  title: string;
  iconName: any;
  children: React.ReactNode;
}

const InsightCard: React.FC<InsightCardProps> = ({
  title,
  iconName,
  children,
}) => (
  <View style={styles.insightCard}>
    <View style={styles.insightCardHeader}>
      <View style={styles.insightIconContainer}>
        <Ionicons name={iconName} size={20} color="#FFB86B" />
      </View>
      <Text style={styles.insightTitle}>{title}</Text>
    </View>
    <View style={styles.insightContent}>{children}</View>
  </View>
);

// Mock data for spending by category
const spendingCategories = [
  {
    id: "1",
    name: "Food & Dining",
    amount: 850,
    percentage: 35,
    color: "#FFB86B",
  },
  { id: "2", name: "Housing", amount: 1200, percentage: 50, color: "#FF8080" },
  {
    id: "3",
    name: "Transportation",
    amount: 200,
    percentage: 8,
    color: "#95B8F6",
  },
  {
    id: "4",
    name: "Entertainment",
    amount: 150,
    percentage: 7,
    color: "#B695F6",
  },
];

const InsightsScreen = () => {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Insights</Text>
        <Text style={styles.headerSubtitle}>August 15, 2025</Text>
      </View>

      <View style={styles.content}>
        {/* Overview Card */}
        <View style={styles.overviewCard}>
          <Text style={styles.overviewTitle}>This Month</Text>
          <View style={styles.overviewAmount}>
            <Text style={styles.overviewAmountLabel}>Total Spending</Text>
            <Text style={styles.overviewAmountValue}>$2,400</Text>
          </View>
          <View style={styles.overviewFooter}>
            <View style={styles.overviewCompare}>
              <Ionicons name="arrow-down" size={16} color="#4cd964" />
              <Text style={styles.overviewCompareText}>
                15% from last month
              </Text>
            </View>
            <Text style={styles.overviewDate}>Aug 1 - Aug 15</Text>
          </View>
        </View>

        {/* Spending by Category */}
        <InsightCard title="Spending by Category" iconName="pie-chart">
          {spendingCategories.map((category) => (
            <View key={category.id} style={styles.categoryItem}>
              <View style={styles.categoryLeft}>
                <View
                  style={[
                    styles.categoryDot,
                    { backgroundColor: category.color },
                  ]}
                />
                <Text style={styles.categoryName}>{category.name}</Text>
              </View>
              <View style={styles.categoryRight}>
                <Text style={styles.categoryAmount}>${category.amount}</Text>
                <Text style={styles.categoryPercentage}>
                  {category.percentage}%
                </Text>
              </View>
            </View>
          ))}
        </InsightCard>

        {/* Budget Status */}
        <InsightCard title="Budget Status" iconName="wallet">
          <View style={styles.budgetItem}>
            <View style={styles.budgetHeader}>
              <Text style={styles.budgetName}>Food & Dining</Text>
              <Text style={styles.budgetAmount}>$850 / $1,000</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  { width: "85%", backgroundColor: "#FFB86B" },
                ]}
              />
            </View>
          </View>

          <View style={styles.budgetItem}>
            <View style={styles.budgetHeader}>
              <Text style={styles.budgetName}>Housing</Text>
              <Text style={styles.budgetAmount}>$1,200 / $1,200</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  { width: "100%", backgroundColor: "#FF8080" },
                ]}
              />
            </View>
          </View>

          <View style={styles.budgetItem}>
            <View style={styles.budgetHeader}>
              <Text style={styles.budgetName}>Entertainment</Text>
              <Text style={styles.budgetAmount}>$150 / $300</Text>
            </View>
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  { width: "50%", backgroundColor: "#B695F6" },
                ]}
              />
            </View>
          </View>
        </InsightCard>

        {/* Financial Tips */}
        <InsightCard title="Smart Recommendations" iconName="bulb">
          <View style={styles.tipItem}>
            <View style={styles.tipIcon}>
              <Ionicons name="trending-down" size={20} color="#FFB86B" />
            </View>
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Reduce Food Spending</Text>
              <Text style={styles.tipText}>
                You've spent 15% more on restaurants this month. Consider
                cooking at home more often.
              </Text>
            </View>
          </View>
          <View style={styles.tipItem}>
            <View style={styles.tipIcon}>
              <Ionicons name="save" size={20} color="#FFB86B" />
            </View>
            <View style={styles.tipContent}>
              <Text style={styles.tipTitle}>Savings Opportunity</Text>
              <Text style={styles.tipText}>
                Based on your spending, you could save an additional $250 this
                month.
              </Text>
            </View>
          </View>
        </InsightCard>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#18192b",
  },
  header: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "white",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#cac9df",
    marginTop: 5,
  },
  content: {
    padding: 16,
  },
  overviewCard: {
    backgroundColor: "#2a2a4e",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  overviewTitle: {
    color: "#cac9df",
    fontSize: 16,
    marginBottom: 12,
  },
  overviewAmount: {
    marginBottom: 16,
  },
  overviewAmountLabel: {
    color: "#cac9df",
    fontSize: 14,
    marginBottom: 4,
  },
  overviewAmountValue: {
    color: "#FFB86B",
    fontSize: 32,
    fontWeight: "bold",
  },
  overviewFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  overviewCompare: {
    flexDirection: "row",
    alignItems: "center",
  },
  overviewCompareText: {
    color: "#4cd964",
    fontSize: 14,
    marginLeft: 4,
  },
  overviewDate: {
    color: "#cac9df",
    fontSize: 14,
  },
  insightCard: {
    backgroundColor: "#2a2a4e",
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  insightCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  insightIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 184, 107, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  insightTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
  insightContent: {
    gap: 12,
  },
  categoryItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 8,
  },
  categoryLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  categoryName: {
    color: "white",
    fontSize: 16,
  },
  categoryRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  categoryAmount: {
    color: "#FFB86B",
    fontSize: 16,
    fontWeight: "500",
  },
  categoryPercentage: {
    color: "#cac9df",
    fontSize: 14,
  },
  budgetItem: {
    marginBottom: 16,
  },
  budgetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  budgetName: {
    color: "white",
    fontSize: 16,
  },
  budgetAmount: {
    color: "#cac9df",
    fontSize: 14,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 4,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  tipItem: {
    flexDirection: "row",
    backgroundColor: "rgba(24, 25, 43, 0.3)",
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  tipIcon: {
    marginRight: 16,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 4,
  },
  tipText: {
    color: "#cac9df",
    fontSize: 14,
    lineHeight: 20,
  },
});

export default InsightsScreen;
