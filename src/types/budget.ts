export interface Budget {
  category: string;
  amount: number;
  spent: number;
  color: string;
  emoji?: string;
}

// Base monthly budget targets (example values) for every available category.
// Adjust amounts to fit real budgeting needs. Colors mirror those in categories.ts.
export const DEFAULT_BUDGETS: Budget[] = [
  { category: "rent", amount: 2000, spent: 0, color: "#2c3e50" },
  { category: "utilities", amount: 300, spent: 0, color: "#f1c40f" },
  { category: "car", amount: 400, spent: 0, color: "#e74c3c" },
  { category: "gas", amount: 250, spent: 0, color: "#e67e22" },
  { category: "insurance", amount: 300, spent: 0, color: "#3498db" },
  { category: "healthcare", amount: 200, spent: 0, color: "#2ecc71" },
  { category: "groceries", amount: 650, spent: 0, color: "#27ae60" },
  { category: "restaurants", amount: 400, spent: 0, color: "#e67e22" },
  { category: "shops", amount: 300, spent: 0, color: "#9b59b6" },
  { category: "entertainment", amount: 200, spent: 0, color: "#9B5DE5" },
  { category: "personalcare", amount: 120, spent: 0, color: "#FF99C8" },
  { category: "gym", amount: 60, spent: 0, color: "#F15BB5" },
  { category: "sports", amount: 120, spent: 0, color: "#FB5607" },
  { category: "travel", amount: 500, spent: 0, color: "#3A86FF" },
  { category: "transportation", amount: 150, spent: 0, color: "#FF006E" },
  { category: "education", amount: 200, spent: 0, color: "#277DA1" },
  { category: "work", amount: 150, spent: 0, color: "#8B8C89" },
  { category: "loans", amount: 500, spent: 0, color: "#E09F3E" },
  { category: "donations", amount: 100, spent: 0, color: "#D4A373" },
  { category: "children", amount: 400, spent: 0, color: "#4ECDC4" },
  { category: "pets", amount: 150, spent: 0, color: "#A8DADC" },
  { category: "seniorcare", amount: 200, spent: 0, color: "#8338EC" },
  { category: "beauty", amount: 100, spent: 0, color: "#FF8EC7" },
  { category: "clothing", amount: 150, spent: 0, color: "#45B7D1" },
  { category: "recreation", amount: 150, spent: 0, color: "#2A9D8F" },
];
