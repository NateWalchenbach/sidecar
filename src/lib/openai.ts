import OpenAI from "openai";
import Constants from "expo-constants";

// Get API key from environment variables or constants
const getApiKey = (): string => {
  // Try to get from environment variables first
  const apiKey =
    Constants.expoConfig?.extra?.openaiApiKey ||
    process.env.OPENAI_API_KEY ||
    process.env.EXPO_PUBLIC_OPENAI_API_KEY;

  if (!apiKey) {
    console.warn(
      "OpenAI API key is not set. Please set OPENAI_API_KEY in environment variables."
    );
    return "dummy-key"; // Return dummy key as fallback (will cause API calls to fail)
  }

  return apiKey;
};

// Create OpenAI client
const openai = new OpenAI({
  apiKey: getApiKey(),
  dangerouslyAllowBrowser: true, // Required for React Native
});

/**
 * Categorizes a transaction using OpenAI's API
 */
export const categorizeTransaction = async (transaction: {
  company: string;
  amount: number;
  description?: string;
}): Promise<{ category: string; confidence: number } | null> => {
  try {
    if (!openai.apiKey) {
      console.error("OpenAI API key not configured");
      return null;
    }

    const prompt = `Categorize the following transaction into one of these categories: groceries, gas, utilities, rent, entertainment, income, transfer, car, healthcare, shops, restaurants, transportation.
Transaction: ${transaction.company}, Amount: $${transaction.amount}${
      transaction.description ? `, Description: ${transaction.description}` : ""
    }
Reply with only the category name in lowercase.`;

    // Using chat completion API (newer than completion API)
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content:
            "You are a financial categorization assistant that replies with only the requested category name.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 10,
      temperature: 0.1, // Low temperature for more consistent results
    });

    const category = response.choices[0]?.message?.content
      ?.trim()
      .toLowerCase();

    if (!category) {
      return null;
    }

    // Extract confidence from response if available
    // For chat completions, we could use the logprobs but that's not easily available
    // So we'll use a default high confidence for now
    const confidence = 0.9;

    return { category, confidence };
  } catch (error) {
    console.error("Error calling OpenAI API:", error);
    return null;
  }
};

export default openai;
