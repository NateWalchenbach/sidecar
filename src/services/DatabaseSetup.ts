import { supabase } from "../lib/supabase";

export class DatabaseSetup {
  static async checkAndCreateTables() {
    try {
      console.log("🔍 Checking database tables...");

      // Test connection by trying to query user_transactions
      const { data, error } = await supabase
        .from("user_transactions")
        .select("count", { count: "exact", head: true });

      if (error) {
        if (
          error.code === "PGRST116" ||
          error.message.includes("does not exist")
        ) {
          console.log(
            "❌ Database tables not found. Please run the setup SQL scripts."
          );
          console.log("📋 Instructions:");
          console.log("1. Go to https://supabase.com/dashboard");
          console.log("2. Open your project");
          console.log("3. Go to SQL Editor");
          console.log("4. Run the SQL scripts from SUPABASE_SETUP.md");

          return {
            success: false,
            error:
              "Database tables not created. Please run the setup SQL scripts in Supabase.",
            needsSetup: true,
          };
        } else {
          console.error("❌ Database connection error:", error);
          return {
            success: false,
            error: error.message,
            needsSetup: false,
          };
        }
      }

      console.log("✅ Database tables exist and accessible");
      return { success: true };
    } catch (error) {
      console.error("❌ Database setup check failed:", error);
      return {
        success: false,
        error: (error as Error).message,
        needsSetup: false,
      };
    }
  }

  static async testUserAccess(userId: string) {
    try {
      console.log("🧪 Testing user database access for:", userId);

      // Try to access user's transactions
      const { data, error } = await supabase
        .from("user_transactions")
        .select("id")
        .eq("user_id", userId)
        .limit(1);

      if (error) {
        console.error("❌ User database access failed:", error);
        return { success: false, error: error.message };
      }

      console.log("✅ User database access working");
      return { success: true, data };
    } catch (error) {
      console.error("❌ User database test failed:", error);
      return { success: false, error: (error as Error).message };
    }
  }
}
