import { useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DatabaseService, DatabaseBudget } from "../services/DatabaseService";
import { useAuth } from "../contexts/AuthContext";
import { CategoryOption, AVAILABLE_CATEGORIES } from "../types/categories";

export interface Budget {
  id: string;
  category: string;
  amount: number;
  spent: number;
  emoji: string;
  color: string;
}

export function useBudgets() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const STORAGE_KEY = "cachedBudgetsV1";

  // Load budgets from database
  async function loadBudgetsFromDatabase() {
    if (!user) return;

    try {
      console.log("🔄 Loading budgets from database...");
      const dbBudgets = await DatabaseService.getBudgets(user.id);

      // Transform database budgets to our Budget format
      const transformedBudgets: Budget[] = dbBudgets.map((dbBudget) => ({
        id: dbBudget.id,
        category: dbBudget.category,
        amount: dbBudget.amount,
        spent: dbBudget.spent,
        emoji: dbBudget.emoji,
        color: dbBudget.color,
      }));

      setBudgets(transformedBudgets);
      console.log(
        `📦 Loaded ${transformedBudgets.length} budgets from database`
      );

      // Also cache locally for offline access
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transformedBudgets)
      );
    } catch (error) {
      console.error("Failed to load budgets from database:", error);
      setError("Failed to load budgets from database");

      // Fallback to local cache if database fails
      await loadFromLocalCache();
    }
  }

  // Load from local cache (fallback)
  async function loadFromLocalCache() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const cached: Budget[] = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length) {
          setBudgets(cached);
          console.log("💾 Hydrated", cached.length, "budgets from cache");
        }
      }
    } catch (e) {
      console.warn("Failed to hydrate cached budgets", (e as any)?.message);
    }
  }

  useEffect(() => {
    if (!user) {
      setBudgets([]);
      setLoading(false);
      return;
    }

    // Load budgets from database
    loadBudgetsFromDatabase().finally(() => {
      setLoading(false);
    });
  }, [user]);

  const addBudget = async (categoryId: string, amount: number) => {
    if (!user) return;

    try {
      // Find the category details
      const categoryOption = AVAILABLE_CATEGORIES.find(
        (cat) => cat.id === categoryId
      );
      if (!categoryOption) {
        throw new Error("Invalid category");
      }

      // Check if budget already exists for this category
      const existingBudget = budgets.find((b) => b.category === categoryId);
      if (existingBudget) {
        throw new Error("Budget for this category already exists");
      }

      const newBudgetData = {
        category: categoryId,
        amount,
        emoji: categoryOption.emoji,
        color: categoryOption.color,
      };

      // Add to database
      const dbBudget = await DatabaseService.addBudget(user.id, newBudgetData);

      // Transform to our format and add to local state
      const newBudget: Budget = {
        id: dbBudget.id,
        category: dbBudget.category,
        amount: dbBudget.amount,
        spent: dbBudget.spent,
        emoji: dbBudget.emoji,
        color: dbBudget.color,
      };

      setBudgets((prev) => [...prev, newBudget]);

      // Update cache
      const updatedBudgets = [...budgets, newBudget];
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBudgets));

      console.log(`✅ Added budget for ${categoryOption.name}: $${amount}`);
    } catch (error) {
      console.error("Failed to add budget:", error);
      setError(
        `Failed to add budget: ${(error as any)?.message || "Unknown error"}`
      );
      throw error;
    }
  };

  const updateBudget = async (
    budgetId: string,
    updates: {
      amount?: number;
      spent?: number;
    }
  ) => {
    if (!user) return;

    try {
      // Update in database
      await DatabaseService.updateBudget(user.id, budgetId, updates);

      // Update local state
      setBudgets((prev) =>
        prev.map((budget) =>
          budget.id === budgetId ? { ...budget, ...updates } : budget
        )
      );

      // Update cache
      const updatedBudgets = budgets.map((budget) =>
        budget.id === budgetId ? { ...budget, ...updates } : budget
      );
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBudgets));

      console.log(`✅ Updated budget ${budgetId}`);
    } catch (error) {
      console.error("Failed to update budget:", error);
      setError("Failed to update budget");
      throw error;
    }
  };

  const deleteBudget = async (budgetId: string) => {
    if (!user) return;

    try {
      // Delete from database
      await DatabaseService.deleteBudget(user.id, budgetId);

      // Update local state
      setBudgets((prev) => prev.filter((budget) => budget.id !== budgetId));

      // Update cache
      const updatedBudgets = budgets.filter((budget) => budget.id !== budgetId);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedBudgets));

      console.log(`✅ Deleted budget ${budgetId}`);
    } catch (error) {
      console.error("Failed to delete budget:", error);
      setError("Failed to delete budget");
      throw error;
    }
  };

  const updateBudgetSpending = async () => {
    if (!user) return;

    try {
      // This will recalculate spending for all budgets based on transactions
      await DatabaseService.updateBudgetSpent(user.id);

      // Reload budgets to get updated spending amounts
      await loadBudgetsFromDatabase();

      console.log("✅ Updated budget spending calculations");
    } catch (error) {
      console.error("Failed to update budget spending:", error);
      setError("Failed to update budget spending");
    }
  };

  const getBudgetForCategory = (categoryId: string): Budget | undefined => {
    return budgets.find((budget) => budget.category === categoryId);
  };

  const getAvailableCategories = (): CategoryOption[] => {
    // Return categories that don't already have budgets
    const usedCategoryIds = new Set(budgets.map((b) => b.category));
    return AVAILABLE_CATEGORIES.filter((cat) => !usedCategoryIds.has(cat.id));
  };

  const getTotalBudgeted = (): number => {
    return budgets.reduce((total, budget) => total + budget.amount, 0);
  };

  const getTotalSpent = (): number => {
    return budgets.reduce((total, budget) => total + budget.spent, 0);
  };

  const getBudgetUtilization = (): number => {
    const totalBudgeted = getTotalBudgeted();
    const totalSpent = getTotalSpent();
    return totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0;
  };

  return {
    budgets,
    loading,
    error,
    addBudget,
    updateBudget,
    deleteBudget,
    updateBudgetSpending,
    getBudgetForCategory,
    getAvailableCategories,
    getTotalBudgeted,
    getTotalSpent,
    getBudgetUtilization,
  };
}
