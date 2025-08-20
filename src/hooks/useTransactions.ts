import { useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { Transaction } from "../components/ui/TransactionCard";
import { CategoryPredictor } from "../lib/categoryPredictor";
import { on, emit } from "../lib/eventBus";
import { useAuth } from "../contexts/AuthContext";
import { DatabaseService } from "../services/DatabaseService";
import { DatabaseSetup } from "../services/DatabaseSetup";

// Extend the result type from CategoryPredictor
interface CategoryResult {
  id: string;
  name: string;
  emoji: string;
  color: string;
  source?: string;
}

export function useTransactions() {
  const { user, session } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [predictionsCompleted, setPredictionsCompleted] = useState(0);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [hydratedFromCache, setHydratedFromCache] = useState(false);
  const [isPlaidLinked, setIsPlaidLinked] = useState(false);
  const nextIdRef = useRef<number>(1000);
  const STORAGE_KEY = `cachedTransactionsV2_${user?.id || "anonymous"}`;

  function resolveApiBase() {
    const envBase =
      (globalThis as any).expo?.env?.EXPO_PUBLIC_API_BASE ||
      process.env.EXPO_PUBLIC_API_BASE;
    if (envBase) return envBase;

    // Try to derive the LAN host when running on a physical device via Expo
    let expoHost: string | undefined;
    try {
      const Constants = require("expo-constants").default;
      const debugHost =
        (Constants as any)?.expoGoConfig?.debuggerHost ||
        (Constants as any)?.manifest?.debuggerHost ||
        (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost;
      if (debugHost) {
        expoHost = debugHost.split(":")[0];
      }
    } catch {}

    if (expoHost && /^\d+\.\d+\.\d+\.\d+$/.test(expoHost)) {
      return `http://${expoHost}:3001`;
    }

    const isAndroid = Platform.OS === "android";
    return isAndroid ? "http://10.0.2.2:3001" : "http://localhost:3001";
  }

  // Check if user has linked Plaid accounts
  async function checkPlaidLinkStatus() {
    if (!user?.id) return false;

    try {
      const API_BASE = resolveApiBase();
      const response = await fetch(
        `${API_BASE}/api/plaid/user/${user.id}/items`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session?.access_token || ""}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        console.log("No Plaid items found or user not linked");
        return false;
      }

      const data = await response.json();
      const hasItems = data.items && data.items.length > 0;
      setIsPlaidLinked(hasItems);
      return hasItems;
    } catch (error) {
      console.error("Error checking Plaid link status:", error);
      return false;
    }
  }

  // Load transactions from Supabase database
  async function loadTransactionsFromDatabase() {
    if (!user?.id) {
      console.log("No authenticated user, skipping database load");
      return [];
    }

    try {
      // First check if database is set up properly
      const setupCheck = await DatabaseSetup.checkAndCreateTables();
      if (!setupCheck.success) {
        if (setupCheck.needsSetup) {
          throw new Error(
            "Database setup required. Please run the SQL scripts in Supabase Dashboard."
          );
        } else {
          throw new Error(`Database error: ${setupCheck.error}`);
        }
      }

      console.log("📊 Loading transactions from database for user:", user.id);
      const dbTransactions = await DatabaseService.getTransactions(user.id);

      const formattedTransactions = dbTransactions.map((tx) => ({
        id: tx.id,
        company: tx.company,
        amount: tx.amount,
        date: tx.date,
        category: tx.category || "Other",
        description: tx.description || "",
      }));

      console.log(
        `✅ Loaded ${formattedTransactions.length} transactions from database`
      );
      return formattedTransactions;
    } catch (error) {
      console.error("❌ Error loading transactions from database:", error);
      throw error;
    }
  }

  // Sync transactions from Plaid API
  async function syncTransactionsFromPlaid() {
    if (!user?.id) {
      throw new Error("No authenticated user");
    }

    try {
      const API_BASE = resolveApiBase();
      console.log("🔄 Syncing transactions from Plaid for user:", user.id);

      // First get the user's Plaid items
      const itemsResponse = await fetch(
        `${API_BASE}/api/plaid/user/${user.id}/items`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session?.access_token || ""}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!itemsResponse.ok) {
        throw new Error(`Failed to get Plaid items: ${itemsResponse.status}`);
      }

      const itemsData = await itemsResponse.json();
      const items = itemsData.items || [];

      if (!items.length) {
        // No Plaid items linked, load from database only
        const dbTransactions = await loadTransactionsFromDatabase();
        setTransactions(dbTransactions);
        return;
      }

      // Sync transactions for the first item (you can extend this for multiple items)
      const firstItem = items[0];
      const syncResponse = await fetch(
        `${API_BASE}/api/plaid/user/${user.id}/sync-transactions`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session?.access_token || ""}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ item_id: firstItem.item_id }),
        }
      );

      if (!syncResponse.ok) {
        throw new Error(`Failed to sync transactions: ${syncResponse.status}`);
      }

      const syncData = await syncResponse.json();
      console.log(`✅ Synced ${syncData.transactionCount || 0} transactions`);

      // Load updated transactions from database
      const updatedTransactions = await loadTransactionsFromDatabase();
      setTransactions(updatedTransactions);
      setTotalTransactions(updatedTransactions.length);
      setPredictionsCompleted(updatedTransactions.length);

      // Cache the updated transactions
      try {
        await AsyncStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(updatedTransactions)
        );
      } catch (error) {
        console.warn("Failed to cache transactions:", error);
      }
    } catch (error) {
      console.error("❌ Error syncing transactions from Plaid:", error);
      throw error;
    }
  }

  useEffect(() => {
    // Don't proceed if user is not authenticated
    if (!user?.id || !session) {
      console.log("⚠️ No authenticated user, clearing transactions");
      setTransactions([]);
      setLoading(false);
      setError(null);
      setIsPlaidLinked(false);
      return;
    }

    // 1. Hydrate from local storage immediately so UI has data before network
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const cached: Transaction[] = JSON.parse(raw);
          if (Array.isArray(cached) && cached.length) {
            setTransactions(cached);
            setTotalTransactions(cached.length);
            setPredictionsCompleted(cached.length);
            console.log(
              "💾 Hydrated",
              cached.length,
              "transactions from cache for user:",
              user.id
            );
          }
        }
      } catch (e) {
        console.warn(
          "Failed to hydrate cached transactions",
          (e as any)?.message
        );
      } finally {
        setHydratedFromCache(true);
      }
    })();

    let cancelled = false;

    async function loadUserTransactions() {
      if (!user?.id || cancelled) return;

      try {
        setLoading(true);
        setError(null);

        // First, check if user has Plaid linked
        const hasPlaidLink = await checkPlaidLinkStatus();

        if (hasPlaidLink) {
          // User has Plaid linked, try to sync and load from Plaid
          console.log(
            "🔗 User has Plaid linked, attempting to sync transactions"
          );
          await syncTransactionsFromPlaid();
        } else {
          // No Plaid linked, load from database only
          console.log("📊 No Plaid linked, loading from database only");
          const dbTransactions = await loadTransactionsFromDatabase();
          if (!cancelled) {
            setTransactions(dbTransactions);
            setTotalTransactions(dbTransactions.length);
            setPredictionsCompleted(dbTransactions.length);
          }
        }
      } catch (error: any) {
        if (!cancelled) {
          console.error("❌ Error loading user transactions:", error);
          setError(error.message || "Failed to load transactions");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadUserTransactions();

    return () => {
      cancelled = true;
    };
  }, [user?.id, session]); // Re-run when user changes

  // Update transaction category
  const updateTransactionCategory = async (
    transactionId: string,
    categoryId: string
  ) => {
    if (!user?.id) {
      console.warn("No authenticated user for updating transaction category");
      return;
    }

    console.log(
      `🔄 Updating transaction ${transactionId} to category ${categoryId} for user ${user.id}`
    );

    try {
      // Update in database
      await DatabaseService.updateTransaction(user.id, transactionId, {
        category: categoryId,
      });

      // Update local state
      setTransactions((current) =>
        current.map((tx) =>
          tx.id === transactionId ? { ...tx, category: categoryId } : tx
        )
      );

      // Update cache
      const updated = transactions.map((tx) =>
        tx.id === transactionId ? { ...tx, category: categoryId } : tx
      );
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (error) {
        console.warn("Failed to cache updated transactions:", error);
      }
    } catch (error) {
      console.error("Failed to update transaction category:", error);
      setError("Failed to update transaction category");
    }
  };

  // Add new transaction
  const addTransaction = async (data: {
    company: string;
    amount: number; // negative = expense, positive = income
    date?: string; // formatted like existing entries
    description?: string;
  }) => {
    if (!user?.id) {
      console.warn("No authenticated user for adding transaction");
      return;
    }

    const dateStr =
      data.date ||
      new Date().toLocaleDateString("en-US", { dateStyle: "medium" });

    // Create transaction object
    const newTxData = {
      company: data.company.trim(),
      amount: data.amount,
      date: dateStr,
      category: "Other", // Default category
      description: data.description,
    };

    try {
      // Add to database
      const dbTransaction = await DatabaseService.addTransaction(
        user.id,
        newTxData
      );

      // Convert to UI format
      const newTx: Transaction = {
        id: dbTransaction.id,
        company: dbTransaction.company,
        amount: dbTransaction.amount,
        date: dbTransaction.date,
        category: dbTransaction.category || "Other",
        description: dbTransaction.description || "",
      };

      // Update local state
      setTransactions((curr) => {
        const updated = [newTx, ...curr];
        // Update cache
        (async () => {
          try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
          } catch (error) {
            console.warn("Failed to cache transactions:", error);
          }
        })();
        return updated;
      });
      setTotalTransactions((t) => t + 1);

      console.log("✅ Transaction added successfully");
    } catch (error) {
      console.error("Failed to add transaction:", error);
      setError("Failed to add transaction");
    }
  };

  // Refresh/sync transactions
  const refreshTransactions = async () => {
    if (!user?.id) {
      console.warn("No authenticated user for refreshing transactions");
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const hasPlaidLink = await checkPlaidLinkStatus();

      if (hasPlaidLink) {
        await syncTransactionsFromPlaid();
      } else {
        const dbTransactions = await loadTransactionsFromDatabase();
        setTransactions(dbTransactions);
        setTotalTransactions(dbTransactions.length);
        setPredictionsCompleted(dbTransactions.length);
      }
    } catch (error: any) {
      console.error("❌ Error refreshing transactions:", error);
      setError(error.message || "Failed to refresh transactions");
    } finally {
      setLoading(false);
    }
  };

  return {
    transactions,
    loading: !hydratedFromCache && loading, // show spinner only until initial cache hydration
    error,
    progress: {
      completed: predictionsCompleted,
      total: totalTransactions,
    },
    hydratedFromCache,
    isPlaidLinked,
    updateTransactionCategory,
    addTransaction,
    refreshTransactions,
  };
}
