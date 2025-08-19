import { useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { Transaction } from "../components/ui/TransactionCard";
import { CategoryPredictor } from "../lib/categoryPredictor";
import { DatabaseService } from "../services/DatabaseService";
import { useAuth } from "../contexts/AuthContext";
import { on, emit } from "../lib/eventBus";

// Extend the result type from CategoryPredictor
interface CategoryResult {
  id: string;
  name: string;
  emoji: string;
  color: string;
  source?: string;
}

export function useTransactions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [predictionsCompleted, setPredictionsCompleted] = useState(0);
  const [totalTransactions, setTotalTransactions] = useState(0);
  const [hydratedFromCache, setHydratedFromCache] = useState(false);
  const nextIdRef = useRef<number>(1000);
  const STORAGE_KEY = "cachedTransactionsV1";
  const { user } = useAuth();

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

  // Load transactions from database
  async function loadTransactionsFromDatabase() {
    if (!user) return;

    try {
      console.log("🔄 Loading transactions from database...");
      const dbTransactions = await DatabaseService.getTransactions(user.id);

      // Transform database transactions to our Transaction format
      const transformedTransactions: Transaction[] = dbTransactions.map(
        (dbTx) => ({
          id: dbTx.id,
          company: dbTx.company,
          amount: dbTx.amount,
          date: new Date(dbTx.date).toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
          }),
          category: dbTx.category || undefined,
          description: dbTx.description || undefined,
          plaid_transaction_id: dbTx.plaid_transaction_id || undefined,
        })
      );

      setTransactions(transformedTransactions);
      setTotalTransactions(transformedTransactions.length);
      setPredictionsCompleted(transformedTransactions.length);
      console.log(
        `📦 Loaded ${transformedTransactions.length} transactions from database`
      );

      // Also cache locally for offline access
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(transformedTransactions)
      );
    } catch (error) {
      console.error("Failed to load transactions from database:", error);
      setError("Failed to load transactions from database");

      // Fallback to local cache if database fails
      await loadFromLocalCache();
    }
  }

  // Load from local cache (fallback)
  async function loadFromLocalCache() {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const cached: Transaction[] = JSON.parse(raw);
        if (Array.isArray(cached) && cached.length) {
          setTransactions(cached);
          setTotalTransactions(cached.length);
          setPredictionsCompleted(cached.length);
          console.log("💾 Hydrated", cached.length, "transactions from cache");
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
  }

  useEffect(() => {
    if (!user) {
      setTransactions([]);
      setLoading(false);
      return;
    }

    // Load transactions from database first
    loadTransactionsFromDatabase().finally(() => {
      setLoading(false);
      setHydratedFromCache(true);
    });

    let cancelled = false;
    let attemptedAutoLink = false;

    async function autoLinkSandboxItem(API_BASE: string) {
      if (attemptedAutoLink) return false;
      attemptedAutoLink = true;
      try {
        console.log("🧪 Attempting automatic sandbox item creation...");

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        const pubResp = await fetch(
          `${API_BASE}/api/plaid/sandbox/public-token`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
          }
        );
        clearTimeout(timeoutId);

        if (!pubResp.ok) {
          console.warn("Failed to get sandbox public token", pubResp.status);
          return false;
        }
        const { public_token } = await pubResp.json();

        const controller2 = new AbortController();
        const timeoutId2 = setTimeout(() => controller2.abort(), 15000);

        const exch = await fetch(
          `${API_BASE}/api/plaid/exchange-public-token`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ public_token, institution: "Auto Sandbox" }),
            signal: controller2.signal,
          }
        );
        clearTimeout(timeoutId2);
        if (!exch.ok) {
          console.warn("Sandbox exchange failed", exch.status);
          return false;
        }
        console.log("✅ Sandbox item linked automatically. Retrying sync...");
        return true;
      } catch (e) {
        console.warn("Auto sandbox link failed", (e as any)?.message);
        if ((e as any)?.name === "AbortError") {
          console.warn("Auto sandbox link timed out after 15 seconds");
        }
        return false;
      }
    }

    async function syncFromPlaid() {
      if (!user) return;

      try {
        const API_BASE = resolveApiBase();
        console.log("🔄 Syncing Plaid transactions from", API_BASE);

        // First get all linked items
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        let resp = await fetch(`${API_BASE}/api/plaid/items`, {
          method: "GET",
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!resp.ok) {
          throw new Error(`Failed to get Plaid items: ${resp.status}`);
        }

        const itemsData = await resp.json();
        const items = itemsData.items || [];
        console.log(`📋 Found ${items.length} linked Plaid items`);

        if (!items.length) {
          setError(
            "No linked Plaid items yet. Creating a sandbox item automatically..."
          );
          const linked = await autoLinkSandboxItem(API_BASE);
          if (linked) {
            return await syncFromPlaid();
          } else {
            setError(
              "No linked items. Go to Profile > Settings to add a sandbox institution."
            );
            return;
          }
        }

        // Get transactions from the first item
        const firstItem = items[0];
        console.log(`🔄 Fetching transactions for item: ${firstItem.item_id}`);

        const controller2 = new AbortController();
        const timeoutId2 = setTimeout(() => controller2.abort(), 30000);

        resp = await fetch(`${API_BASE}/api/plaid/transactions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item_id: firstItem.item_id }),
          signal: controller2.signal,
        });
        clearTimeout(timeoutId2);

        if (!resp.ok) {
          let bodyText = "";
          try {
            bodyText = await resp.text();
          } catch {}
          const msg = `Plaid transactions failed ${resp.status} ${bodyText}`;
          console.warn(msg);
          setError(msg);
          return;
        }

        const data = await resp.json();
        const rawTxs: any[] = data.transactions || [];
        console.log(`📦 Received ${rawTxs.length} raw transactions from Plaid`);

        // Transform raw Plaid transactions to our format
        const transformedTxs: Transaction[] = rawTxs.map((t) => {
          const company = t.merchant_name || t.name || "Unknown";
          const amount =
            t.amount > 0 ? -Math.abs(t.amount) : Math.abs(t.amount);
          const date = t.date; // Keep original date format for database

          return {
            id: `temp_${t.transaction_id}`, // Temporary ID, database will assign real one
            company,
            amount,
            date,
            category: undefined,
            description: t.name !== company ? t.name : undefined,
            plaid_transaction_id: t.transaction_id,
          };
        });

        console.log(
          `🔄 Transformed ${transformedTxs.length} transactions, syncing to database...`
        );

        // Sync transactions to database
        await DatabaseService.syncPlaidTransactions(user.id, transformedTxs);

        // Categorize transactions
        if (cancelled) return;
        setTotalTransactions(transformedTxs.length);
        let completed = 0;
        for (const baseTx of transformedTxs) {
          try {
            const result: any = await CategoryPredictor.predictCategory({
              company: baseTx.company,
              amount: baseTx.amount,
              description: baseTx.description,
            });
            if (result?.id) {
              baseTx.category = result.id;
              // Update category in database if it was predicted
              // Note: This assumes the transaction was already saved to database
              // You might want to batch these updates for better performance
            }
          } catch {}
          completed++;
          if (!cancelled) setPredictionsCompleted(completed);
        }

        // Reload from database to get the latest data with proper IDs
        await loadTransactionsFromDatabase();

        setError(null);
        console.log("✅ Plaid sync completed successfully");
      } catch (e) {
        console.error("Plaid sync failed:", e);
        if ((e as any)?.name === "AbortError") {
          setError(
            "Network timeout - Please check your connection and try again"
          );
        } else {
          setError(`Sync failed: ${(e as any)?.message || "Unknown error"}`);
        }
      }
    }

    return () => {
      cancelled = true;
    };
  }, [user]);

  const addTransaction = async (company: string, amount: number) => {
    if (!user) return;

    try {
      const newTransaction: Omit<Transaction, "id"> = {
        company,
        amount,
        date: new Date().toISOString().split("T")[0], // YYYY-MM-DD format
        category: undefined,
        description: undefined,
      };

      // Add to database
      const dbTransaction = await DatabaseService.addTransaction(
        user.id,
        newTransaction
      );

      // Transform to our format and add to local state
      const formattedTransaction: Transaction = {
        id: dbTransaction.id,
        company: dbTransaction.company,
        amount: dbTransaction.amount,
        date: new Date(dbTransaction.date).toLocaleDateString("en-US", {
          month: "short",
          day: "2-digit",
          year: "numeric",
        }),
        category: dbTransaction.category || undefined,
        description: dbTransaction.description || undefined,
        plaid_transaction_id: dbTransaction.plaid_transaction_id || undefined,
      };

      setTransactions((prev) => [formattedTransaction, ...prev]);

      // Update cache
      const updatedTransactions = [formattedTransaction, ...transactions];
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedTransactions)
      );

      // Predict category
      try {
        const result: any = await CategoryPredictor.predictCategory({
          company,
          amount,
          description: undefined,
        });
        if (result?.id) {
          await updateTransactionCategory(formattedTransaction.id, result.id);
        }
      } catch (error) {
        console.warn("Failed to predict category:", error);
      }

      emit("transactionAdded", formattedTransaction);
    } catch (error) {
      console.error("Failed to add transaction:", error);
      setError("Failed to add transaction");
    }
  };

  const updateTransactionCategory = async (
    transactionId: string,
    categoryId: string
  ) => {
    if (!user) return;

    try {
      // Update in database
      await DatabaseService.updateTransaction(user.id, transactionId, {
        category: categoryId,
      });

      // Update local state
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.id === transactionId ? { ...tx, category: categoryId } : tx
        )
      );

      // Update cache
      const updatedTransactions = transactions.map((tx) =>
        tx.id === transactionId ? { ...tx, category: categoryId } : tx
      );
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedTransactions)
      );

      emit("categoryUpdated", { transactionId, categoryId });
    } catch (error) {
      console.error("Failed to update transaction category:", error);
      setError("Failed to update category");
    }
  };

  const deleteTransaction = async (transactionId: string) => {
    if (!user) return;

    try {
      // Delete from database
      await DatabaseService.deleteTransaction(user.id, transactionId);

      // Update local state
      setTransactions((prev) => prev.filter((tx) => tx.id !== transactionId));

      // Update cache
      const updatedTransactions = transactions.filter(
        (tx) => tx.id !== transactionId
      );
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(updatedTransactions)
      );

      emit("transactionDeleted", transactionId);
    } catch (error) {
      console.error("Failed to delete transaction:", error);
      setError("Failed to delete transaction");
    }
  };

  const syncTransactions = async () => {
    if (!user) return;

    setLoading(true);
    setError(null);

    try {
      // First reload from database
      await loadTransactionsFromDatabase();

      // Then try to sync new data from Plaid
      // This would involve calling the Plaid sync function
      // For now, just reload from database
      console.log("🔄 Manual sync completed");
    } catch (error) {
      console.error("Manual sync failed:", error);
      setError("Sync failed");
    } finally {
      setLoading(false);
    }
  };

  return {
    transactions,
    loading,
    error,
    predictionsCompleted,
    totalTransactions,
    hydratedFromCache,
    addTransaction,
    updateTransactionCategory,
    deleteTransaction,
    syncTransactions,
  };
}
