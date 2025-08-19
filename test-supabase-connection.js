// Test Supabase Connection
// Run this in your app's console or create a test button

import { supabase } from "./src/lib/supabase";

export const testSupabaseConnection = async () => {
  console.log("🔌 Testing Supabase connection...");

  try {
    // Test 1: Check if client is initialized
    console.log("Supabase URL:", supabase.supabaseUrl);
    console.log(
      "Supabase Key (first 20 chars):",
      supabase.supabaseKey?.substring(0, 20) + "..."
    );

    // Test 2: Try to get session
    const { data: session, error: sessionError } =
      await supabase.auth.getSession();
    console.log("Current session:", session);
    if (sessionError) console.error("Session error:", sessionError);

    // Test 3: Try a simple database query (this will fail if RLS is strict, but that's ok)
    const { data, error } = await supabase
      .from("user_profiles")
      .select("count(*)")
      .limit(1);

    if (error) {
      console.log(
        "Database query error (this might be expected due to RLS):",
        error.message
      );
    } else {
      console.log("Database connection successful:", data);
    }

    console.log("✅ Supabase connection test completed");
  } catch (error) {
    console.error("❌ Supabase connection failed:", error);
  }
};

// To run this test, call: testSupabaseConnection();
