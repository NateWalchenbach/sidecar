import { AVAILABLE_CATEGORIES } from "../types/categories";

// A simple rule-based system to guess categories based on transaction details
export function suggestCategory(
  company: string,
  amount: number
): string | undefined {
  const companyLower = company.toLowerCase();

  // Mortgage / Rent
  if (
    companyLower.includes("mortgage") ||
    companyLower.includes("rent") ||
    companyLower.includes("apartment") ||
    companyLower.includes("property") ||
    companyLower.includes("leasing") ||
    companyLower.includes("realty")
  ) {
    return "rent";
  }

  // Utilities
  if (
    companyLower.includes("electric") ||
    companyLower.includes("water") ||
    companyLower.includes("gas company") ||
    companyLower.includes("utility") ||
    companyLower.includes("power") ||
    companyLower.includes("energy") ||
    companyLower.includes("sewage") ||
    companyLower.includes("waste") ||
    companyLower.includes("internet") ||
    companyLower.includes("cable") ||
    companyLower.includes("phone")
  ) {
    return "utilities";
  }

  // Car related
  if (
    companyLower.includes("car") ||
    companyLower.includes("auto") ||
    companyLower.includes("vehicle") ||
    companyLower.includes("dealership") ||
    companyLower.includes("mechanic") ||
    companyLower.includes("repair") ||
    companyLower.includes("toyota") ||
    companyLower.includes("honda") ||
    companyLower.includes("ford") ||
    companyLower.includes("carmax")
  ) {
    return "car";
  }

  // Gas stations
  if (
    companyLower.includes("gas") ||
    companyLower.includes("shell") ||
    companyLower.includes("chevron") ||
    companyLower.includes("exxon") ||
    companyLower.includes("mobil") ||
    companyLower.includes("bp") ||
    companyLower.includes("texaco") ||
    companyLower.includes("arco")
  ) {
    return "gas";
  }

  // Insurance
  if (
    companyLower.includes("insurance") ||
    companyLower.includes("geico") ||
    companyLower.includes("state farm") ||
    companyLower.includes("progressive") ||
    companyLower.includes("allstate") ||
    companyLower.includes("nationwide") ||
    companyLower.includes("liberty mutual") ||
    companyLower.includes("farmers")
  ) {
    return "insurance";
  }

  // Groceries
  if (
    companyLower.includes("grocery") ||
    companyLower.includes("food") ||
    companyLower.includes("market") ||
    companyLower.includes("safeway") ||
    companyLower.includes("kroger") ||
    companyLower.includes("trader") ||
    companyLower.includes("whole foods") ||
    companyLower.includes("costco") ||
    companyLower.includes("sams club") ||
    companyLower.includes("aldi") ||
    companyLower.includes("walmart grocery")
  ) {
    return "groceries";
  }

  // Restaurants
  if (
    companyLower.includes("restaurant") ||
    companyLower.includes("cafe") ||
    companyLower.includes("coffee") ||
    companyLower.includes("starbucks") ||
    companyLower.includes("mcdonalds") ||
    companyLower.includes("burger") ||
    companyLower.includes("pizza") ||
    companyLower.includes("grill") ||
    companyLower.includes("diner") ||
    companyLower.includes("bistro") ||
    companyLower.includes("bar & grill") ||
    companyLower.includes("kitchen")
  ) {
    return "restaurants";
  }

  // Shops
  if (
    companyLower.includes("amazon") ||
    companyLower.includes("walmart") ||
    companyLower.includes("target") ||
    companyLower.includes("store") ||
    companyLower.includes("shop") ||
    companyLower.includes("mall") ||
    companyLower.includes("retail") ||
    companyLower.includes("outlet") ||
    companyLower.includes("best buy") ||
    companyLower.includes("home depot") ||
    companyLower.includes("lowes")
  ) {
    return "shops";
  }

  // Healthcare
  if (
    companyLower.includes("health") ||
    companyLower.includes("medical") ||
    companyLower.includes("doctor") ||
    companyLower.includes("hospital") ||
    companyLower.includes("clinic") ||
    companyLower.includes("pharmacy") ||
    companyLower.includes("dental") ||
    companyLower.includes("vision") ||
    companyLower.includes("laboratory") ||
    companyLower.includes("urgent care") ||
    companyLower.includes("walgreens") ||
    companyLower.includes("cvs")
  ) {
    return "healthcare";
  }

  // Return undefined if no match found
  return undefined;
}
