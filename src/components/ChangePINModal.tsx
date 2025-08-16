import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getPIN, setPIN } from "../utils/pinStorage";

interface ChangePINModalProps {
  visible: boolean;
  onClose: () => void;
}

const ChangePINModal: React.FC<ChangePINModalProps> = ({
  visible,
  onClose,
}) => {
  const [currentPIN, setCurrentPIN] = useState("");
  const [newPIN, setNewPIN] = useState("");
  const [confirmPIN, setConfirmPIN] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    setError("");

    // Validate input
    if (!currentPIN || !newPIN || !confirmPIN) {
      setError("Please fill in all fields");
      return;
    }

    if (newPIN !== confirmPIN) {
      setError("New PINs do not match");
      return;
    }

    if (newPIN.length !== 4) {
      setError("PIN must be 4 digits");
      return;
    }

    if (!/^\d{4}$/.test(newPIN)) {
      setError("PIN must contain only numbers");
      return;
    }

    setIsLoading(true);

    try {
      // Validate current PIN
      const storedPIN = await getPIN();

      if (currentPIN !== storedPIN) {
        setError("Current PIN is incorrect");
        setIsLoading(false);
        return;
      }

      // Set new PIN
      const success = await setPIN(newPIN);

      if (success) {
        Alert.alert("Success", "Your PIN has been updated successfully");
        resetFields();
        onClose();
      } else {
        setError("Failed to update PIN. Please try again.");
      }
    } catch (error) {
      console.error("Error changing PIN:", error);
      setError("An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetFields = () => {
    setCurrentPIN("");
    setNewPIN("");
    setConfirmPIN("");
    setError("");
  };

  const handleClose = () => {
    resetFields();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>Change PIN</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#ccc" />
            </TouchableOpacity>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Current PIN</Text>
            <TextInput
              style={styles.input}
              value={currentPIN}
              onChangeText={setCurrentPIN}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              placeholder="Enter current PIN"
              placeholderTextColor="#777"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>New PIN</Text>
            <TextInput
              style={styles.input}
              value={newPIN}
              onChangeText={setNewPIN}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              placeholder="Enter new 4-digit PIN"
              placeholderTextColor="#777"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm New PIN</Text>
            <TextInput
              style={styles.input}
              value={confirmPIN}
              onChangeText={setConfirmPIN}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              placeholder="Confirm new PIN"
              placeholderTextColor="#777"
            />
          </View>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            <Text style={styles.submitButtonText}>
              {isLoading ? "Updating..." : "Update PIN"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#232345",
    borderRadius: 16,
    padding: 20,
    width: "85%",
    maxWidth: 400,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#FFB86B",
  },
  closeButton: {
    padding: 5,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    marginBottom: 6,
    color: "#fff",
  },
  input: {
    backgroundColor: "#1e1e3a",
    borderRadius: 8,
    padding: 12,
    color: "#fff",
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  errorText: {
    color: "#FF6B6B",
    marginVertical: 10,
    textAlign: "center",
  },
  submitButton: {
    backgroundColor: "#FFB86B",
    borderRadius: 8,
    padding: 15,
    alignItems: "center",
    marginTop: 10,
  },
  submitButtonText: {
    color: "#232345",
    fontSize: 16,
    fontWeight: "600",
  },
});

export default ChangePINModal;
