import { useState, useEffect, useRef } from "react";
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
  const nextIdRef = useRef<number>(1000);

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
    let cancelled = false;
    async function initialSyncFromPlaid() {
      try {
        setLoading(true);
        const API_BASE = resolveApiBase();
        console.log("🔄 Initial Plaid sync from", API_BASE);
        const resp = await fetch(`${API_BASE}/api/plaid/sync-latest`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ count: 40 }),
        });
        if (!resp.ok) {
          let bodyText = "";
          try {
            bodyText = await resp.text();
          } catch {}
          const msg = `Plaid sync-latest failed ${resp.status} ${bodyText}`;
          console.warn(msg);
          setError(msg);
          return;
        }
        const data = await resp.json();
        const rawTxs: any[] = data.transactions || [];
        if (!rawTxs.length) {
          // Secondary diagnostic: check status + items
          try {
            const statusResp = await fetch(`${API_BASE}/api/plaid/status`);
            if (statusResp.ok) {
              const status = await statusResp.json();
              if (!status.devMock && !status.linkedItemCount) {
                setError(
                  "No linked Plaid items. Go to Profile > Settings > + to create a sandbox institution, then Sync."
                );
              } else if (status.devMock) {
                setError(
                  "Mock mode active but zero transactions returned. Try tapping Sync in Profile to force generation."
                );
              }
            }
          } catch (e: any) {
            console.warn("Status check failed", e?.message);
          }
        }
        if (cancelled) return;
        setTotalTransactions(rawTxs.length);
        const predicted: Transaction[] = [];
        let completed = 0;
        for (const raw of rawTxs) {
          const baseTx: Transaction = {
            id: raw.id,
            company: raw.company,
            amount: raw.amount,
            date: raw.date,
            category: undefined,
            description: raw.description,
          };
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
        if (!cancelled) setTransactions(predicted);
        console.log("✅ Initial Plaid transaction load complete");
      } catch (e: any) {
        if (!cancelled) {
          console.error("❌ Initial Plaid load failed", e);
          setError(e?.message || "Initial Plaid load failed");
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
          return [...filtered, ...curr];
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

    setTransactions((curr) => [newTx, ...curr]);
    setTotalTransactions((t) => t + 1);

    try {
      const prediction = (await CategoryPredictor.predictCategory({
        company: newTx.company,
        amount: newTx.amount,
        description: newTx.description,
      })) as CategoryResult | null;
      if (prediction) {
        setTransactions((curr) =>
          curr.map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  category: prediction.id,
                }
              : tx
          )
        );
      }
    } catch (e) {
      console.error("Prediction failed for new transaction", e);
    }
  };

  return {
    transactions,
    loading,
    error,
    progress: {
      completed: predictionsCompleted,
      total: totalTransactions,
    },
    updateTransactionCategory,
    addTransaction,
  };
}
