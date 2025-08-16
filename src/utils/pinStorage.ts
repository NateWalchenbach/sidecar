import AsyncStorage from "@react-native-async-storage/async-storage";

const PIN_STORAGE_KEY = "user_pin";
const DEFAULT_PIN = "1234"; // Default PIN

export const getPIN = async (): Promise<string> => {
  try {
    const storedPIN = await AsyncStorage.getItem(PIN_STORAGE_KEY);
    return storedPIN || DEFAULT_PIN;
  } catch (error) {
    console.error("Error retrieving PIN:", error);
    return DEFAULT_PIN;
  }
};

export const setPIN = async (newPIN: string): Promise<boolean> => {
  try {
    await AsyncStorage.setItem(PIN_STORAGE_KEY, newPIN);
    return true;
  } catch (error) {
    console.error("Error saving PIN:", error);
    return false;
  }
};

export const validatePIN = async (enteredPIN: string): Promise<boolean> => {
  const currentPIN = await getPIN();
  return enteredPIN === currentPIN;
};
