import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Keyboard,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { validatePIN } from "../../utils/pinStorage";

interface PinEntryScreenProps {
  onSuccess: () => void;
}

const PinEntryScreen: React.FC<PinEntryScreenProps> = ({ onSuccess }) => {
  const [pin, setPin] = useState<string>("");
  const [error, setError] = useState<string>("");
  const inputRef = useRef<TextInput>(null);

  // Handle PIN digit entry
  const handlePinChange = (text: string) => {
    // Only allow digits
    const cleanedText = text.replace(/[^0-9]/g, "");

    if (cleanedText.length <= 4) {
      setPin(cleanedText);

      // Auto-submit when PIN is complete
      if (cleanedText.length === 4 && !isValidating) {
        validatePin(cleanedText);
      }
    }
  };

  const [isValidating, setIsValidating] = useState(false);

  // Validate the PIN
  const validatePin = async (pinToValidate: string = pin) => {
    setIsValidating(true);
    try {
      const isValid = await validatePIN(pinToValidate);

      if (isValid) {
        setError("");
        onSuccess();
      } else {
        setError("Incorrect PIN. Try again.");
        setPin(""); // Clear PIN on incorrect entry
      }
    } catch (error) {
      console.error("PIN validation error:", error);
      setError("An error occurred. Please try again.");
      setPin("");
    } finally {
      setIsValidating(false);
    }
  };

  // Create PIN display (dots)
  const renderPinDots = () => {
    const dots = [];
    for (let i = 0; i < 4; i++) {
      dots.push(
        <View
          key={i}
          style={[styles.pinDot, i < pin.length ? styles.pinDotFilled : {}]}
        />
      );
    }
    return <View style={styles.pinDotsContainer}>{dots}</View>;
  };

  return (
    <Pressable style={styles.container} onPress={Keyboard.dismiss}>
      <LinearGradient colors={["#18192b", "#2c1a23"]} style={styles.gradient}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardAvoid}
        >
          <View style={styles.content}>
            <Text style={styles.title}>Enter PIN</Text>

            {/* PIN dots display */}
            {renderPinDots()}

            {/* Hidden input for PIN entry */}
            <TextInput
              ref={inputRef}
              style={styles.hiddenInput}
              value={pin}
              onChangeText={handlePinChange}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              autoFocus
            />

            <TouchableOpacity
              style={styles.button}
              onPress={() => validatePin()}
              disabled={pin.length !== 4 || isValidating}
            >
              {isValidating ? (
                <ActivityIndicator size="small" color="#18192b" />
              ) : (
                <Text style={styles.buttonText}>Unlock</Text>
              )}
            </TouchableOpacity>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            {/* Focus the input when clicking anywhere */}
            <TouchableOpacity
              style={styles.focusTrigger}
              onPress={() => inputRef.current?.focus()}
            />
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  keyboardAvoid: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    alignItems: "center",
    width: "80%",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#FFB86B",
    marginBottom: 40,
  },
  pinDotsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 40,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#FFB86B",
    marginHorizontal: 8,
  },
  pinDotFilled: {
    backgroundColor: "#FFB86B",
  },
  hiddenInput: {
    position: "absolute",
    opacity: 0,
    height: 0,
    width: 0,
  },
  button: {
    backgroundColor: "#FFB86B",
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: "#18192b",
    fontSize: 18,
    fontWeight: "bold",
  },
  errorText: {
    color: "#ff6b6b",
    marginTop: 20,
    fontSize: 16,
  },
  focusTrigger: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
});

export default PinEntryScreen;
