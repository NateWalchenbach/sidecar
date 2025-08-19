import { useState, useEffect, useRef } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { Transaction } from "../components/ui/TransactionCard";
import { CategoryPredictor } from "../lib/categoryPredictor";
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

  useEffect(() => {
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
              "transactions from cache"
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
    let attemptedAutoLink = false; // guard against infinite retry

    async function autoLinkSandboxItem(API_BASE: string) {
      if (attemptedAutoLink) return false;
      attemptedAutoLink = true;
      try {
        console.log(
          "🧪 Attempting automatic sandbox item creation (no linked items detected)..."
        );

        // Create timeout for requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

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
    async function initialSyncFromPlaid() {
      try {
        setLoading(true);
        const API_BASE = resolveApiBase();
        console.log("🔄 Initial Plaid transaction load from", API_BASE);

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
          // No items - try auto-linking
          setError(
            "No linked Plaid items yet. Creating a sandbox item automatically..."
          );
          const linked = await autoLinkSandboxItem(API_BASE);
          if (linked) {
            return await initialSyncFromPlaid();
          } else {
            setError(
              "No linked items. Go to Profile > Settings and tap + to add a sandbox institution, then Sync."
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
        const transformedTxs = rawTxs.map((t, index) => {
          const company = t.merchant_name || t.name || "Unknown";
          const amount =
            t.amount > 0 ? -Math.abs(t.amount) : Math.abs(t.amount); // Plaid: positive = expense, we want negative = expense
          const date = new Date(t.date).toLocaleDateString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
          });

          return {
            id: `plaid_${t.transaction_id}`,
            company,
            amount,
            date,
            category: undefined,
            description: t.name !== company ? t.name : undefined,
          };
        });

        console.log(
          `🔄 Transformed ${transformedTxs.length} transactions, running categorization...`
        );

        if (cancelled) return;
        setTotalTransactions(transformedTxs.length);
        const predicted: Transaction[] = [];
        let completed = 0;
        for (const baseTx of transformedTxs) {
          try {
            const result: any = await CategoryPredictor.predictCategory({
              company: baseTx.company,
              amount: baseTx.amount,
              description: baseTx.description,
            });
            if (result?.id) baseTx.category = result.id;
          } catch {}
          predicted.push(baseTx);
          completed++;
          if (!cancelled) setPredictionsCompleted(completed);
        }
        if (!cancelled) {
          setTransactions(predicted);
          try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(predicted));
          } catch {}
        }
        console.log("✅ Initial Plaid transaction load complete");
      } catch (e: any) {
        if (!cancelled) {
          console.error("❌ Initial Plaid load failed", e);
          const msg = e?.message || "Initial Plaid load failed";

          // Provide more specific error messages
          if (e?.name === "AbortError") {
            setError(
              `Request timed out after 30 seconds. Check if backend is running at ${resolveApiBase()}`
            );
          } else if (msg.includes("Network")) {
            setError(
              `${msg} - Is the backend server running & reachable? (Expected base: ${resolveApiBase()})`
            );
          } else if (msg.includes("Failed to fetch")) {
            setError(
              `Cannot reach backend at ${resolveApiBase()}. Is the server running?`
            );
          } else {
            setError(msg);
          }
          // Fallback: attempt to load bundled sample so UI isn't empty
          try {
            const sample = require("../data/transactions.json");
            if (Array.isArray(sample) && sample.length) {
              console.log(
                "🟡 Using bundled sample transactions fallback (Plaid unavailable)"
              );
              const sampleTx = sample.slice(0, 20).map((s: any, i: number) => ({
                id: s.id || `sample-${i}`,
                company: s.company,
                amount: s.amount,
                date: s.date,
                category: s.category,
                description: s.description,
              }));
              setTransactions(sampleTx);
              try {
                await AsyncStorage.setItem(
                  STORAGE_KEY,
                  JSON.stringify(sampleTx)
                );
              } catch {}
            }
          } catch {}
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    initialSyncFromPlaid();

    const off = on<any>("plaid-sync", async (payload) => {
      try {
        let newTxs = payload?.transactions as any[] | undefined;
        if (!newTxs) {
          const API_BASE = resolveApiBase();
          const resp = await fetch(`${API_BASE}/api/plaid/sync-latest`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ count: 30 }),
          });
          if (resp.ok) {
            const data = await resp.json();
            newTxs = data.transactions || [];
          }
        }
        if (!newTxs || !newTxs.length) return;
        const predicted: Transaction[] = [];
        for (const raw of newTxs) {
          const tx: Transaction = {
            id: raw.id,
            company: raw.company,
            amount: raw.amount,
            date: raw.date,
            category: undefined,
            description: raw.description,
          };
          try {
            const result: any = await CategoryPredictor.predictCategory({
              company: tx.company,
              amount: tx.amount,
              description: tx.description,
            });
            if (result?.id) tx.category = result.id;
          } catch {}
          predicted.push(tx);
        }
        setTransactions((curr) => {
          const existing = new Set(curr.map((c) => c.id));
          const filtered = predicted.filter((p) => !existing.has(p.id));
          const merged = [...filtered, ...curr];
          (async () => {
            try {
              await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
            } catch {}
          })();
          return merged;
        });
        setTotalTransactions((t) => t + predicted.length);
        emit("plaid-sync-complete", { added: predicted.length });
      } catch (e: any) {
        const msg = e?.message || "Plaid sync listener failed";
        console.warn(msg, e);
        setError(msg);
      }
    });

    return () => {
      cancelled = true;
      off();
    };
  }, []);

  const updateTransactionCategory = async (
    transactionId: string,
    categoryId: string
  ) => {
    console.log(
      `🔄 Manually updating transaction ${transactionId} to category ${categoryId}`
    );

    setTransactions((current) =>
      current.map((tx) =>
        tx.id === transactionId ? { ...tx, category: categoryId } : tx
      )
    );
  };

  const addTransaction = async (data: {
    company: string;
    amount: number; // negative = expense, positive = income
    date?: string; // formatted like existing entries
    description?: string;
  }) => {
    const id = (nextIdRef.current++).toString();
    const dateStr =
      data.date ||
      new Date().toLocaleDateString("en-US", { dateStyle: "medium" });

    // Create optimistic transaction without category first
    const newTx: Transaction = {
      id,
      company: data.company.trim(),
      amount: data.amount,
      date: dateStr,
      category: undefined,
      description: data.description,
    };

    setTransactions((curr) => {
      const updated = [newTx, ...curr];
      (async () => {
        try {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch {}
      })();
      return updated;
    });
    setTotalTransactions((t) => t + 1);

    try {
      const prediction = (await CategoryPredictor.predictCategory({
        company: newTx.company,
        amount: newTx.amount,
        description: newTx.description,
      })) as CategoryResult | null;
      if (prediction) {
        setTransactions((curr) => {
          const updated = curr.map((tx) =>
            tx.id === id ? { ...tx, category: prediction.id } : tx
          );
          (async () => {
            try {
              await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
            } catch {}
          })();
          return updated;
        });
      }
    } catch (e) {
      console.error("Prediction failed for new transaction", e);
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
    updateTransactionCategory,
    addTransaction,
  };
}
