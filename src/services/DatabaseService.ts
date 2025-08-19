import { supabase } from "../lib/supabase";
import { Transaction } from "../components/ui/TransactionCard";

export interface DatabaseTransaction {
  id: string;
  user_id: string;
  company: string;
  amount: number;
  date: string;
  category: string | null;
  description: string | null;
  plaid_transaction_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DatabaseBudget {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  spent: number;
  emoji: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export class DatabaseService {
  // Transaction methods
  static async getTransactions(userId: string): Promise<DatabaseTransaction[]> {
    const { data, error } = await supabase
      .from("user_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false });

    if (error) {
      console.error("Error fetching transactions:", error);
      throw error;
    }

    return data || [];
  }

  static async addTransaction(
    userId: string,
    transaction: Omit<Transaction, "id">
  ): Promise<DatabaseTransaction> {
    const { data, error } = await supabase
      .from("user_transactions")
      .insert([
        {
          user_id: userId,
          company: transaction.company,
          amount: transaction.amount,
          date: transaction.date,
          category: transaction.category || null,
          description: transaction.description || null,
          plaid_transaction_id: transaction.plaid_transaction_id || null,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Error adding transaction:", error);
      throw error;
    }

    return data;
  }

  static async updateTransaction(
    userId: string,
    transactionId: string,
    updates: Partial<Transaction>
  ): Promise<DatabaseTransaction> {
    const { data, error } = await supabase
      .from("user_transactions")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", transactionId)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      console.error("Error updating transaction:", error);
      throw error;
    }

    return data;
  }

  static async deleteTransaction(
    userId: string,
    transactionId: string
  ): Promise<void> {
    const { error } = await supabase
      .from("user_transactions")
      .delete()
      .eq("id", transactionId)
      .eq("user_id", userId);

    if (error) {
      console.error("Error deleting transaction:", error);
      throw error;
    }
  }

  static async syncPlaidTransactions(
    userId: string,
    transactions: Transaction[]
  ): Promise<void> {
    // First, get existing Plaid transactions to avoid duplicates
    const { data: existingTransactions, error: fetchError } = await supabase
      .from("user_transactions")
      .select("plaid_transaction_id")
      .eq("user_id", userId)
      .not("plaid_transaction_id", "is", null);

    if (fetchError) {
      console.error("Error fetching existing transactions:", fetchError);
      throw fetchError;
    }

    const existingPlaidIds = new Set(
      existingTransactions?.map((t) => t.plaid_transaction_id) || []
    );

    // Filter out transactions that already exist
    const newTransactions = transactions.filter(
      (t) =>
        t.plaid_transaction_id && !existingPlaidIds.has(t.plaid_transaction_id)
    );

    if (newTransactions.length === 0) {
      return;
    }

    // Insert new transactions
    const { error } = await supabase.from("user_transactions").insert(
      newTransactions.map((transaction) => ({
        user_id: userId,
        company: transaction.company,
        amount: transaction.amount,
        date: transaction.date,
        category: transaction.category || null,
        description: transaction.description || null,
        plaid_transaction_id: transaction.plaid_transaction_id,
      }))
    );

    if (error) {
      console.error("Error syncing Plaid transactions:", error);
      throw error;
    }
  }

  // Budget methods
  static async getBudgets(userId: string): Promise<DatabaseBudget[]> {
    const { data, error } = await supabase
      .from("user_budgets")
      .select("*")
      .eq("user_id", userId)
      .order("category");

    if (error) {
      console.error("Error fetching budgets:", error);
      throw error;
    }

    return data || [];
  }

  static async addBudget(
    userId: string,
    budget: {
      category: string;
      amount: number;
      emoji: string;
      color: string;
    }
  ): Promise<DatabaseBudget> {
    const { data, error } = await supabase
      .from("user_budgets")
      .insert([
        {
          user_id: userId,
          category: budget.category,
          amount: budget.amount,
          spent: 0,
          emoji: budget.emoji,
          color: budget.color,
        },
      ])
      .select()
      .single();

    if (error) {
      console.error("Error adding budget:", error);
      throw error;
    }

    return data;
  }

  static async updateBudget(
    userId: string,
    budgetId: string,
    updates: {
      category?: string;
      amount?: number;
      spent?: number;
      emoji?: string;
      color?: string;
    }
  ): Promise<DatabaseBudget> {
    const { data, error } = await supabase
      .from("user_budgets")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", budgetId)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      console.error("Error updating budget:", error);
      throw error;
    }

    return data;
  }

  static async deleteBudget(userId: string, budgetId: string): Promise<void> {
    const { error } = await supabase
      .from("user_budgets")
      .delete()
      .eq("id", budgetId)
      .eq("user_id", userId);

    if (error) {
      console.error("Error deleting budget:", error);
      throw error;
    }
  }

  static async updateBudgetSpent(userId: string): Promise<void> {
    // This would typically be done with a SQL function or trigger
    // For now, we'll calculate spending client-side and update
    const transactions = await this.getTransactions(userId);
    const budgets = await this.getBudgets(userId);

    for (const budget of budgets) {
      const spent = transactions
        .filter((t) => t.category === budget.category && t.amount < 0)
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      if (spent !== budget.spent) {
        await this.updateBudget(userId, budget.id, { spent });
      }
    }
  }
}
