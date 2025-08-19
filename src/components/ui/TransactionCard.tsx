import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
} from "react-native";
import { AVAILABLE_CATEGORIES } from "../../types/categories";
import { CategoryPredictor } from "../../lib/categoryPredictor";

export type Transaction = {
  id: string;
  company: string;
  date: string;
  amount: number;
  icon?: string;
  category?: string;
  description?: string; // Added optional description field
  plaid_transaction_id?: string; // Added for Plaid integration
};

interface TransactionCardProps {
  transaction: Transaction;
  onUpdateCategory?: (transactionId: string, categoryId: string) => void;
}

const TransactionCard: React.FC<TransactionCardProps> = ({
  transaction,
  onUpdateCategory,
}) => {
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [suggestedCategoryId, setSuggestedCategoryId] = useState<string | null>(
    null
  );

  const category = AVAILABLE_CATEGORIES.find(
    (cat) => cat.id === transaction.category
  );
  const suggestedCategory = suggestedCategoryId
    ? AVAILABLE_CATEGORIES.find((cat) => cat.id === suggestedCategoryId)
    : null;

  useEffect(() => {
    // Only suggest if there's no category assigned
    async function predictCategory() {
      if (!transaction.category) {
        console.log(
          `🔍 Predicting category for transaction: ${transaction.id}`
        );

        const prediction = await CategoryPredictor.predictCategory({
          company: transaction.company,
          amount: transaction.amount,
          description: transaction.description,
        });

        if (prediction) {
          console.log(
            `✅ Got prediction for ${transaction.company}: ${prediction.name}`
          );
          setSuggestedCategoryId(prediction.id);
        }
      }
    }

    predictCategory();
  }, [transaction.company, transaction.amount, transaction.category]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Transaction type indicator (I or E) */}
        <View style={styles.indicator}>
          <View style={styles.indicatorBox}>
            <Text style={styles.indicatorText}>
              {transaction.amount > 0 ? "I" : "E"}
            </Text>
          </View>
        </View>

        <View style={styles.leftSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{transaction.company[0]}</Text>
          </View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{transaction.company}</Text>
          </View>
        </View>

        <View style={styles.rightSection}>
          <TouchableOpacity
            onPress={() => {
              if (suggestedCategoryId && !transaction.category) {
                // If there's a suggestion and no category, apply it directly
                onUpdateCategory?.(transaction.id, suggestedCategoryId);
              } else {
                setShowCategoryPicker(true);
              }
            }}
            style={styles.categoryButton}
          >
            <Text style={styles.emoji}>
              {category?.emoji || suggestedCategory?.emoji || "📋"}
            </Text>
            {!transaction.category && suggestedCategory ? (
              <View style={styles.suggestionContainer}>
                <Text style={styles.suggestionText}>
                  Suggested: {suggestedCategory.name}
                </Text>
                <Text style={styles.acceptText}>(tap to accept)</Text>
              </View>
            ) : (
              <Text style={styles.categoryText}>
                {category?.name || "Select Category"}
              </Text>
            )}
          </TouchableOpacity>

          <View style={styles.amountContainer}>
            {(() => {
              const isIncome = transaction.amount > 0;
              const amountDisplay = isIncome
                ? `$${transaction.amount.toLocaleString()}`
                : `-$${Math.abs(transaction.amount).toLocaleString()}`;
              return (
                <Text
                  style={[styles.amountText, isIncome && styles.amountIncome]}
                >
                  {amountDisplay}
                </Text>
              );
            })()}
          </View>
        </View>
      </View>

      <Modal
        visible={showCategoryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Category</Text>

            <ScrollView style={styles.categoriesScroll}>
              <View style={styles.categoriesGrid}>
                {AVAILABLE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={async () => {
                      onUpdateCategory?.(transaction.id, cat.id);
                      setShowCategoryPicker(false);

                      // Update cache with user correction
                      await CategoryPredictor.updateCategory(
                        transaction.company,
                        cat
                      );
                    }}
                    style={[
                      styles.categoryOption,
                      cat.id === transaction.category &&
                        styles.selectedCategory,
                    ]}
                  >
                    <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                    <Text
                      style={[
                        styles.categoryName,
                        cat.id === transaction.category &&
                          styles.selectedCategoryText,
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TouchableOpacity
              onPress={() => setShowCategoryPicker(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: "100%",
    backgroundColor: "#141326",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
    position: "relative",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 56,
  },
  indicator: {
    position: "absolute",
    left: 8,
    top: "50%",
    transform: [{ translateY: -8 }],
  },
  indicatorBox: {
    width: 14,
    height: 14,
    borderWidth: 1,
    borderColor: "#9ca3af",
    borderRadius: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  indicatorText: {
    color: "#9ca3af",
    fontSize: 9,
    fontWeight: "500",
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginLeft: 24,
  },
  avatar: {
    height: 36,
    width: 36,
    backgroundColor: "white",
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: "black",
    fontWeight: "bold",
    fontSize: 16,
  },
  companyInfo: {
    flexDirection: "column",
    gap: 4,
  },
  companyName: {
    fontWeight: "600",
    color: "rgba(255, 255, 255, 0.9)",
    fontSize: 14,
  },
  rightSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  categoryButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    backgroundColor: "#18192b",
  },
  emoji: {
    fontSize: 16,
  },
  suggestionContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  suggestionText: {
    color: "#cac9df",
    fontSize: 12,
  },
  acceptText: {
    color: "#e3b43c",
    fontSize: 10,
  },
  categoryText: {
    color: "#cac9df",
    fontSize: 12,
  },
  amountContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
    backgroundColor: "#18192b",
  },
  amountText: {
    fontWeight: "600",
    color: "white",
    fontSize: 14,
  },
  amountIncome: {
    color: "#10B981", // green for income
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  modalContent: {
    backgroundColor: "#18192b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: "80%",
  },
  modalTitle: {
    color: "white",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 24,
    textAlign: "center",
  },
  categoriesScroll: {
    flex: 1,
  },
  categoriesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  categoryOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    minWidth: "45%",
    backgroundColor: "#141326",
  },
  selectedCategory: {
    backgroundColor: "#e3b43c",
  },
  categoryEmoji: {
    fontSize: 24,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: "normal",
    color: "white",
  },
  selectedCategoryText: {
    color: "#18192b",
  },
  cancelButton: {
    marginTop: 24,
    backgroundColor: "#6b7280",
    padding: 12,
    borderRadius: 12,
  },
  cancelText: {
    color: "white",
    textAlign: "center",
    fontWeight: "500",
  },
});

export default TransactionCard;
