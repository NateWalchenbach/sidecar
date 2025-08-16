export interface CategoryOption {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export const AVAILABLE_CATEGORIES: CategoryOption[] = [
  // Housing & Utilities
  { id: "rent", name: "Mortgage / Rent", emoji: "🏠", color: "#2c3e50" },
  { id: "utilities", name: "Utilities", emoji: "⚡", color: "#f1c40f" },

  // Transportation
  { id: "car", name: "Car", emoji: "🚗", color: "#e74c3c" },
  { id: "gas", name: "Gas", emoji: "⛽", color: "#e67e22" },

  // Insurance & Healthcare
  { id: "insurance", name: "Insurance", emoji: "🛡️", color: "#3498db" },
  { id: "healthcare", name: "Healthcare", emoji: "🏥", color: "#2ecc71" },

  // Food & Shopping
  { id: "groceries", name: "Groceries", emoji: "🛒", color: "#27ae60" },
  { id: "restaurants", name: "Restaurants", emoji: "🍽️", color: "#e67e22" },
  { id: "shops", name: "Shops", emoji: "🛍️", color: "#9b59b6" },

  // Personal & Entertainment
  { id: "entertainment", name: "Entertainment", emoji: "🎮", color: "#9B5DE5" },
  { id: "personalcare", name: "Personal Care", emoji: "🧴", color: "#FF99C8" },
  { id: "gym", name: "Gym & Fitness", emoji: "🏋️", color: "#F15BB5" },
  { id: "sports", name: "Sports", emoji: "⚽", color: "#FB5607" },

  // Travel & Transport
  { id: "travel", name: "Travel & Vacation", emoji: "✈️", color: "#3A86FF" },
  {
    id: "transportation",
    name: "Transportation",
    emoji: "🚌",
    color: "#FF006E",
  },

  // Education & Work
  { id: "education", name: "Education", emoji: "📚", color: "#277DA1" },
  { id: "work", name: "Work Expenses", emoji: "💼", color: "#8B8C89" },

  // Financial
  { id: "loans", name: "Loans", emoji: "💰", color: "#E09F3E" },
  { id: "donations", name: "Donations", emoji: "🎗️", color: "#D4A373" },

  // Family & Care
  { id: "children", name: "Children", emoji: "👶", color: "#4ECDC4" },
  { id: "pets", name: "Pets", emoji: "🐾", color: "#A8DADC" },
  { id: "seniorcare", name: "Senior Care", emoji: "👴", color: "#8338EC" },

  // Lifestyle
  { id: "beauty", name: "Beauty", emoji: "💄", color: "#FF8EC7" },
  { id: "clothing", name: "Clothing", emoji: "👕", color: "#45B7D1" },
  { id: "recreation", name: "Recreation", emoji: "🎨", color: "#2A9D8F" },
];
