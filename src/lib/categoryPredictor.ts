import { CategoryOption } from "../types/categories";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const CATEGORY_PREDICTOR_LOADED = true;
console.log("[CategoryPredictor] SAFE predictor loaded");

// Feature flag for remote classification
const ENABLE_REMOTE_CLASSIFY = true; // Enable server-based classification

// Set up a constant for cache TTL
const CACHE_TTL = 60 * 60; // 1 hour in seconds

// In-memory cache to replace Redis temporarily
class TemporaryCache {
  private static cache = new Map<string, { value: any; expiry: number }>();

  static async get<T>(key: string): Promise<T | null> {
    try {
      const item = this.cache.get(key);
      if (!item) return null;

      // Check if expired
      if (item.expiry < Date.now()) {
        this.cache.delete(key);
        return null;
      }

      return item.value as T;
    } catch (error) {
      console.error("Cache GET error:", error);
      return null;
    }
  }

  static async set(
    key: string,
    value: any,
    options?: { ex?: number }
  ): Promise<void> {
    try {
      // Default TTL: 1 hour
      const ttlMs = options?.ex ? options.ex * 1000 : 60 * 60 * 1000;
      const expiry = Date.now() + ttlMs;
      this.cache.set(key, { value, expiry });
      console.log(`Cached: ${key} (expires in ${ttlMs / 1000}s)`);
    } catch (error) {
      console.error("Cache SET error:", error);
    }
  }
}

// Use our temporary cache instead of Redis
const RedisClient = TemporaryCache;

// Define class with export keyword
export class CategoryPredictorClass {
  // Map internal / backend / OpenAI category names to frontend AVAILABLE_CATEGORIES ids
  private static categoryIdMap: Record<string, string> = {
    groceries: "groceries",
    gas: "gas",
    utilities: "utilities",
    rent: "rent",
    entertainment: "entertainment",
    income: "income",
    transfer: "transfer",
    uncategorized: "uncategorized",
    car: "car",
    healthcare: "healthcare",
    shops: "shops",
    restaurants: "restaurants",
    transportation: "transportation",
    dining: "restaurants",
    food: "groceries",
    shopping: "shops",
    transport: "transportation",
    health: "healthcare",
  };

  private static mapCategoryId(id: string): string {
    return this.categoryIdMap[id.toLowerCase()] || id.toLowerCase();
  }

  private static makeKey(merchant: string): string {
    return `category:${merchant.toLowerCase().trim()}`;
  }

  static async predictCategory(transaction: {
    company: string;
    amount: number;
    description?: string;
  }): Promise<CategoryOption | null> {
    // Attempt to flush any pending manual updates to backend first
    await this.flushPendingUpdates();
    const merchantKey = this.makeKey(transaction.company);

    try {
      console.log("🔍 Categorizing transaction:", transaction.company);

      // 0. Check manual AsyncStorage mappings (persistent across app restarts)
      try {
        const raw = await AsyncStorage.getItem("manualCategoryMappings");
        if (raw) {
          const map = JSON.parse(raw) as Record<string, { id: string }>;
          const lookup = map[transaction.company.toLowerCase().trim()];
          if (lookup) {
            const manualCategory = this.createCategoryOption(lookup.id);
            console.log(
              "📁 Local persistent mapping hit:",
              transaction.company,
              "→",
              manualCategory.id
            );
            // seed caches for faster future lookups
            await RedisClient.set(merchantKey, manualCategory, {
              ex: CACHE_TTL,
            });
            return manualCategory;
          }
        }
      } catch (storageErr) {
        console.warn("AsyncStorage mapping read failed", storageErr);
      }

      // 1. Check memory cache first
      const cached = await RedisClient.get<CategoryOption>(merchantKey);
      if (cached) {
        console.log("✅ Cache hit for merchant:", transaction.company);
        return cached;
      }

      // 2. Check pattern memory
      const patternResult = await this.checkPatternMatch(transaction.company);
      if (patternResult) {
        console.log(
          "🧠 Pattern match found for:",
          transaction.company,
          "→",
          patternResult.name
        );
        // Cache this specific merchant too
        await RedisClient.set(merchantKey, patternResult, {
          ex: CACHE_TTL,
        });
        return patternResult;
      }

      // 3. Remote classification via backend (if enabled)
      let category: CategoryOption | null = null;
      if (ENABLE_REMOTE_CLASSIFY) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          const resp = await fetch(
            process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "") +
              "/api/predict-category",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                company: transaction.company,
                amount: transaction.amount,
                description: transaction.description,
              }),
              signal: controller.signal,
            }
          );
          clearTimeout(timeout);
          if (resp.ok) {
            const data = (await resp.json()) as {
              category?: string;
              source?: string;
            };
            if (data?.category) {
              const mapped = this.createCategoryOption(data.category);
              category = { ...mapped, source: data.source || "remote" } as any;
              console.log(
                "🌐 Remote category:",
                transaction.company,
                "→",
                mapped.id,
                `(${data.source || "remote"})`
              );
            }
          } else {
            console.warn("Remote classify failed status", resp.status);
          }
        } catch (e) {
          console.warn("Remote classify error, falling back to local rules", e);
        }
      }

      // 4. Use rule-based fallback
      if (!category) {
        category = this.predictWithRules(transaction);
      }

      // 5. Cache the result
      if (category) {
        await RedisClient.set(merchantKey, category, {
          ex: CACHE_TTL,
        });
        await this.learnFromPrediction(transaction.company, category);
        console.log(
          "💾 Cached result for:",
          transaction.company,
          "→",
          category.name
        );
      }

      return category;
    } catch (error) {
      console.error("❌ Error predicting category:", error);
      // Fallback to rule-based
      console.log("⚠️ Using rule-based fallback due to error");
      return this.predictWithRules(transaction);
    }
  }

  // Simple rule-based categorization as fallback
  private static predictWithRules(transaction: {
    company: string;
    amount: number;
    description?: string;
  }): CategoryOption {
    const merchantLower = transaction.company.toLowerCase();

    // Basic rules for common merchant types
    if (transaction.amount > 0) {
      return this.createCategoryOption("income");
    } else if (
      merchantLower.includes("transfer") ||
      merchantLower.includes("zelle") ||
      merchantLower.includes("paypal")
    ) {
      return this.createCategoryOption("transfer");
    } else if (
      merchantLower.includes("uber") ||
      merchantLower.includes("lyft") ||
      merchantLower.includes("taxi") ||
      merchantLower.includes("metro") ||
      merchantLower.includes("transit")
    ) {
      return this.createCategoryOption("transport");
    } else if (
      merchantLower.includes("market") ||
      merchantLower.includes("grocery") ||
      merchantLower.includes("food") ||
      merchantLower.includes("supermarket")
    ) {
      return this.createCategoryOption("groceries");
    } else if (
      merchantLower.includes("restaurant") ||
      merchantLower.includes("cafe") ||
      merchantLower.includes("bar") ||
      merchantLower.includes("grill") ||
      merchantLower.includes("coffee")
    ) {
      return this.createCategoryOption("dining");
    } else if (
      merchantLower.includes("gas") ||
      merchantLower.includes("shell") ||
      merchantLower.includes("exxon") ||
      merchantLower.includes("chevron") ||
      merchantLower.includes("mobil")
    ) {
      return this.createCategoryOption("gas");
    } else if (
      merchantLower.includes("netflix") ||
      merchantLower.includes("spotify") ||
      merchantLower.includes("amazon prime") ||
      merchantLower.includes("hulu") ||
      merchantLower.includes("disney") ||
      merchantLower.includes("cinema") ||
      merchantLower.includes("theater")
    ) {
      return this.createCategoryOption("entertainment");
    } else if (
      merchantLower.includes("electric") ||
      merchantLower.includes("water") ||
      merchantLower.includes("gas bill") ||
      merchantLower.includes("phone") ||
      merchantLower.includes("internet") ||
      merchantLower.includes("utility")
    ) {
      return this.createCategoryOption("utilities");
    } else if (
      merchantLower.includes("doctor") ||
      merchantLower.includes("pharmacy") ||
      merchantLower.includes("hospital") ||
      merchantLower.includes("medical") ||
      merchantLower.includes("clinic")
    ) {
      return this.createCategoryOption("health");
    }

    // Default to shopping for most transactions
    return this.createCategoryOption("shopping");
  }

  private static createCategoryOption(category: string): CategoryOption {
    const mapped = this.mapCategoryId(category);
    return {
      id: mapped,
      name: mapped.charAt(0).toUpperCase() + mapped.slice(1),
      emoji: this.getCategoryEmoji(mapped),
      color: this.getCategoryColor(mapped),
    };
  }

  private static getCategoryColor(category: string): string {
    const colors: Record<string, string> = {
      groceries: "#10B981",
      dining: "#F59E0B",
      gas: "#8B5CF6",
      transport: "#06B6D4",
      shopping: "#6366F1",
      utilities: "#84CC16",
      rent: "#F97316",
      entertainment: "#EC4899",
      health: "#EF4444",
      income: "#10B981",
      transfer: "#6B7280",
      uncategorized: "#9CA3AF",
    };
    return colors[category.toLowerCase()] || "#9CA3AF";
  }

  private static getCategoryEmoji(category: string): string {
    const emojis: Record<string, string> = {
      groceries: "🛒",
      dining: "🍽️",
      gas: "⛽",
      transport: "🚗",
      shopping: "🛍️",
      utilities: "⚡",
      rent: "🏠",
      entertainment: "🎬",
      health: "🏥",
      income: "💰",
      transfer: "💸",
      uncategorized: "❓",
    };
    return emojis[category.toLowerCase()] || "❓";
  }

  static async updateCategory(
    merchant: string,
    category: CategoryOption
  ): Promise<void> {
    console.log("📝 User updated category for:", merchant, "→", category.name);
    const merchantKey = this.makeKey(merchant);

    // Store in temporary cache
    await RedisClient.set(merchantKey, category, {
      ex: CACHE_TTL,
    });

    // Learn from user corrections
    await this.learnFromUserFeedback(merchant, category);

    // Persist mapping locally using AsyncStorage
    try {
      const raw = await AsyncStorage.getItem("manualCategoryMappings");
      const map = raw
        ? (JSON.parse(raw) as Record<string, { id: string }>)
        : {};
      map[merchant.toLowerCase().trim()] = { id: category.id };
      await AsyncStorage.setItem("manualCategoryMappings", JSON.stringify(map));
      console.log(
        "💾 Saved manual mapping locally:",
        merchant,
        "→",
        category.id
      );
    } catch (e) {
      console.warn("Failed saving manual mapping to AsyncStorage", e);
    }
  }

  // Simplified pattern matching using local memory cache
  private static patternMemory: Record<string, CategoryOption> = {};

  // 🧠 Simplified learning system - store in memory
  private static async learnFromPrediction(
    merchant: string,
    category: CategoryOption
  ): Promise<void> {
    try {
      // Simplified - just store exact merchant names
      const key = merchant.toLowerCase().trim();
      this.patternMemory[key] = category;
      console.log("🧠 Learned from:", merchant, "→", category.name);

      // Also cache in our temporary cache for persistence during session
      await RedisClient.set(this.makeKey(merchant), category, {
        ex: CACHE_TTL,
      });
    } catch (error) {
      console.error("Learning error:", error);
    }
  }

  // 🔍 Simplified pattern matching
  private static async checkPatternMatch(
    merchant: string
  ): Promise<CategoryOption | null> {
    try {
      const key = merchant.toLowerCase().trim();

      // Direct match from memory
      if (this.patternMemory[key]) {
        return this.patternMemory[key];
      }

      // No pattern matching in the temporary version
      return null;
    } catch (error) {
      console.error("Pattern matching error:", error);
      return null;
    }
  }

  // Learn from user manual corrections - simplified
  private static async learnFromUserFeedback(
    merchant: string,
    category: CategoryOption
  ): Promise<void> {
    console.log(
      "📚 Learning from user feedback:",
      merchant,
      "→",
      category.name
    );
    await this.learnFromPrediction(merchant, category);
  }

  // --- Pending update queue (for future backend sync) ---
  private static pendingFlushInProgress = false;

  private static async queuePendingUpdate(
    merchant: string,
    categoryId: string
  ) {
    try {
      const raw = await AsyncStorage.getItem("manualPendingCategoryUpdates");
      const list: { merchant: string; categoryId: string; ts: number }[] = raw
        ? JSON.parse(raw)
        : [];
      list.push({ merchant, categoryId, ts: Date.now() });
      await AsyncStorage.setItem(
        "manualPendingCategoryUpdates",
        JSON.stringify(list)
      );
      console.log("⏳ Queued pending category update:", merchant, categoryId);
    } catch (e) {
      console.warn("Failed to queue pending update", e);
    }
  }

  private static async flushPendingUpdates() {
    if (this.pendingFlushInProgress) return;
    // Skip flushing for React Native version since no backend API
    return;
  }
}

// Create the named export that matches what TransactionCard.tsx is looking for
export const CategoryPredictor = CategoryPredictorClass;

// Also provide default export for flexibility
export default CategoryPredictorClass;

// Keep a hard reference to ensure class isn't tree-shaken in unusual edge cases
export const __CATEGORY_PREDICTOR_REFERENCE__ = CategoryPredictorClass;
