import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { useAuth } from "../contexts/AuthContext";
import { DatabaseSetup } from "../services/DatabaseSetup";
import { supabase } from "../lib/supabase";

export const DiagnosticsScreen: React.FC = () => {
  const { user, session } = useAuth();
  const [tests, setTests] = useState<any[]>([]);
  const [running, setRunning] = useState(false);

  const runDiagnostics = async () => {
    setRunning(true);
    const results: any[] = [];

    // Test 1: Authentication
    results.push({
      name: "Authentication",
      status: user ? "PASS" : "FAIL",
      message: user ? `User: ${user.email}` : "Not authenticated",
    });

    // Test 2: Supabase Connection
    try {
      const { data, error } = await supabase.auth.getSession();
      results.push({
        name: "Supabase Connection",
        status: error ? "FAIL" : "PASS",
        message: error ? error.message : "Connected successfully",
      });
    } catch (error) {
      results.push({
        name: "Supabase Connection",
        status: "FAIL",
        message: (error as Error).message,
      });
    }

    // Test 3: Database Tables
    if (user) {
      try {
        const setupCheck = await DatabaseSetup.checkAndCreateTables();
        results.push({
          name: "Database Tables",
          status: setupCheck.success ? "PASS" : "FAIL",
          message: setupCheck.success
            ? "Tables exist and accessible"
            : setupCheck.needsSetup
            ? "Tables need to be created in Supabase"
            : setupCheck.error,
        });
      } catch (error) {
        results.push({
          name: "Database Tables",
          status: "FAIL",
          message: (error as Error).message,
        });
      }

      // Test 4: User Database Access
      try {
        const userTest = await DatabaseSetup.testUserAccess(user.id);
        results.push({
          name: "User Database Access",
          status: userTest.success ? "PASS" : "FAIL",
          message: userTest.success
            ? "User can access their data"
            : userTest.error,
        });
      } catch (error) {
        results.push({
          name: "User Database Access",
          status: "FAIL",
          message: (error as Error).message,
        });
      }
    }

    // Test 5: API Server Connection
    try {
      const response = await fetch("http://localhost:3001/api/plaid/status");
      const data = await response.json();
      results.push({
        name: "API Server",
        status: response.ok ? "PASS" : "FAIL",
        message: response.ok ? "Server responding" : "Server not responding",
      });
    } catch (error) {
      results.push({
        name: "API Server",
        status: "FAIL",
        message: (error as Error).message,
      });
    }

    // Test 6: User-specific Plaid Endpoints
    if (user) {
      try {
        const response = await fetch(
          `http://localhost:3001/api/plaid/user/${user.id}/items`
        );
        const data = await response.json();
        results.push({
          name: "Plaid User Endpoints",
          status: response.ok ? "PASS" : "FAIL",
          message: response.ok
            ? `Found ${data.items?.length || 0} items`
            : "Endpoint not accessible",
        });
      } catch (error) {
        results.push({
          name: "Plaid User Endpoints",
          status: "FAIL",
          message: (error as Error).message,
        });
      }
    }

    setTests(results);
    setRunning(false);
  };

  const showSetupInstructions = () => {
    Alert.alert(
      "Database Setup Required",
      "You need to create the database tables in Supabase:\n\n" +
        "1. Go to https://supabase.com/dashboard\n" +
        "2. Open your project\n" +
        "3. Go to SQL Editor\n" +
        "4. Run the SQL scripts from SUPABASE_SETUP.md",
      [{ text: "OK" }]
    );
  };

  useEffect(() => {
    runDiagnostics();
  }, []);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>System Diagnostics</Text>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={runDiagnostics}
        disabled={running}
      >
        <Text style={styles.refreshButtonText}>
          {running ? "Running Tests..." : "Refresh Tests"}
        </Text>
      </TouchableOpacity>

      {tests.map((test, index) => (
        <View key={index} style={styles.testItem}>
          <View style={styles.testHeader}>
            <Text style={styles.testName}>{test.name}</Text>
            <Text
              style={[
                styles.testStatus,
                { color: test.status === "PASS" ? "#4CAF50" : "#F44336" },
              ]}
            >
              {test.status}
            </Text>
          </View>
          <Text style={styles.testMessage}>{test.message}</Text>
        </View>
      ))}

      <TouchableOpacity
        style={styles.helpButton}
        onPress={showSetupInstructions}
      >
        <Text style={styles.helpButtonText}>Show Setup Instructions</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: "#f5f5f5",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  refreshButton: {
    backgroundColor: "#2196F3",
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  refreshButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "600",
  },
  testItem: {
    backgroundColor: "white",
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  testHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  testName: {
    fontSize: 16,
    fontWeight: "600",
  },
  testStatus: {
    fontSize: 14,
    fontWeight: "bold",
  },
  testMessage: {
    fontSize: 14,
    color: "#666",
  },
  helpButton: {
    backgroundColor: "#FF9800",
    padding: 15,
    borderRadius: 8,
    marginTop: 20,
  },
  helpButtonText: {
    color: "white",
    textAlign: "center",
    fontWeight: "600",
  },
});
