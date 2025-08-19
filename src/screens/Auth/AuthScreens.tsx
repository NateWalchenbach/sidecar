import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useAuth } from "../../contexts/AuthContext";
import SocialAuthButtons from "../../components/SocialAuthButtons";

interface AuthScreenProps {
  onNavigateToSignUp?: () => void;
  onNavigateToSignIn?: () => void;
}

export const SignInScreen: React.FC<AuthScreenProps> = ({
  onNavigateToSignUp,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();

  const handleSignIn = async () => {
    if (!email || !password) {
      Alert.alert(
        "Missing Information",
        "Please enter both email and password"
      );
      return;
    }

    setLoading(true);

    try {
      const { error } = await signIn(email, password);
      setLoading(false);

      if (error) {
        // Handle specific sign-in error cases
        let errorTitle = "Sign In Failed";
        let errorMessage = error.message;

        if (
          error.message.includes("Invalid login credentials") ||
          error.message.includes("invalid_credentials")
        ) {
          errorTitle = "Invalid Credentials";
          errorMessage =
            "The email or password you entered is incorrect. Please check your credentials and try again.";
        } else if (error.message.includes("Email not confirmed")) {
          errorTitle = "Email Not Verified";
          errorMessage =
            "Please check your email and click the verification link before signing in.";
        } else if (error.message.includes("Too many requests")) {
          errorTitle = "Too Many Attempts";
          errorMessage =
            "Too many sign-in attempts. Please wait a few minutes before trying again.";
        } else if (error.message.includes("User not found")) {
          errorTitle = "Account Not Found";
          errorMessage =
            "No account found with this email address. Would you like to create a new account?";
        }

        const buttons: any[] = [{ text: "OK" }];

        // Add "Sign Up" button for user not found
        if (error.message.includes("User not found") && onNavigateToSignUp) {
          buttons.push({ text: "Sign Up", onPress: onNavigateToSignUp });
        }

        Alert.alert(errorTitle, errorMessage, buttons);
      }
    } catch (error: any) {
      setLoading(false);
      console.error("SignIn catch error:", error);

      let errorMessage = "Unable to sign in. Please try again.";

      if (!navigator.onLine) {
        errorMessage =
          "No internet connection. Please check your network and try again.";
      } else if (error.message.includes("fetch")) {
        errorMessage =
          "Unable to connect to our servers. Please check your internet connection and try again.";
      }

      Alert.alert("Connection Error", errorMessage);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          padding: 20,
          backgroundColor: "#18192b",
        }}
      >
        <View style={{ alignItems: "center", marginBottom: 40 }}>
          <Text
            style={{
              fontSize: 32,
              fontWeight: "bold",
              color: "#FFB86B",
              marginBottom: 8,
            }}
          >
            Welcome Back
          </Text>
          <Text style={{ fontSize: 16, color: "#cac9df", textAlign: "center" }}>
            Sign in to access your SideCar AI dashboard
          </Text>
        </View>

        <View style={{ marginBottom: 20 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              marginBottom: 8,
              color: "#cac9df",
            }}
          >
            Email
          </Text>
          <TextInput
            style={{
              borderWidth: 1,
              borderColor: "#414458",
              borderRadius: 12,
              padding: 16,
              fontSize: 16,
              backgroundColor: "#232345",
              color: "#ffffff",
            }}
            placeholder="Enter your email"
            placeholderTextColor="#9ca3af"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        <View style={{ marginBottom: 30 }}>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              marginBottom: 8,
              color: "#cac9df",
            }}
          >
            Password
          </Text>
          <TextInput
            style={{
              borderWidth: 1,
              borderColor: "#414458",
              borderRadius: 12,
              padding: 16,
              fontSize: 16,
              backgroundColor: "#232345",
              color: "#ffffff",
            }}
            placeholder="Enter your password"
            placeholderTextColor="#9ca3af"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />
        </View>

        <TouchableOpacity
          style={{
            backgroundColor: loading ? "#8B5A2B" : "#FFB86B",
            borderRadius: 12,
            padding: 18,
            alignItems: "center",
            marginBottom: 20,
            opacity: loading ? 0.7 : 1,
            shadowColor: "#FFB86B",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 6,
          }}
          onPress={handleSignIn}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#18192b" />
          ) : (
            <Text style={{ color: "#18192b", fontSize: 18, fontWeight: "700" }}>
              Sign In
            </Text>
          )}
        </TouchableOpacity>

        <SocialAuthButtons />

        {onNavigateToSignUp && (
          <TouchableOpacity
            onPress={onNavigateToSignUp}
            style={{ alignItems: "center", marginTop: 20, padding: 16 }}
          >
            <Text style={{ color: "#cac9df", fontSize: 16 }}>
              Don't have an account?{" "}
              <Text style={{ color: "#FFB86B", fontWeight: "600" }}>
                Sign Up
              </Text>
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export const SignUpScreen: React.FC<AuthScreenProps> = ({
  onNavigateToSignIn,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [loading, setLoading] = useState(false);
  const [signUpSuccess, setSignUpSuccess] = useState(false);
  const [successEmail, setSuccessEmail] = useState("");
  const { signUp } = useAuth();

  // Validation states
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [firstNameError, setFirstNameError] = useState("");
  const [lastNameError, setLastNameError] = useState("");

  // Validation functions
  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError("Email is required");
      return false;
    }
    if (!emailRegex.test(email)) {
      setEmailError("Please enter a valid email address");
      return false;
    }
    setEmailError("");
    return true;
  };

  const validatePassword = (password: string) => {
    if (!password) {
      setPasswordError("Password is required");
      return false;
    }
    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return false;
    }
    setPasswordError("");
    return true;
  };

  const validateConfirmPassword = (confirmPass: string) => {
    if (!confirmPass) {
      setConfirmPasswordError("Please confirm your password");
      return false;
    }
    if (confirmPass !== password) {
      setConfirmPasswordError("Passwords do not match");
      return false;
    }
    setConfirmPasswordError("");
    return true;
  };

  const validateFirstName = (name: string) => {
    if (!name.trim()) {
      setFirstNameError("First name is required");
      return false;
    }
    setFirstNameError("");
    return true;
  };

  const validateLastName = (name: string) => {
    if (!name.trim()) {
      setLastNameError("Last name is required");
      return false;
    }
    setLastNameError("");
    return true;
  };

  const handleSignUp = async () => {
    const fullName = `${firstName.trim()} ${lastName.trim()}`;

    // Validate all fields
    const isEmailValid = validateEmail(email);
    const isPasswordValid = validatePassword(password);
    const isConfirmPasswordValid = validateConfirmPassword(confirmPassword);
    const isFirstNameValid = validateFirstName(firstName);
    const isLastNameValid = validateLastName(lastName);

    if (
      !isEmailValid ||
      !isPasswordValid ||
      !isConfirmPasswordValid ||
      !isFirstNameValid ||
      !isLastNameValid
    ) {
      return;
    }

    setLoading(true);

    try {
      const { error } = await signUp(email, password, fullName);
      setLoading(false);

      if (error) {
        // Handle specific error cases
        let errorTitle = "Sign Up Failed";
        let errorMessage = error.message;

        if (error.message.includes("User already registered")) {
          errorTitle = "Account Already Exists";
          errorMessage = `An account with ${email} already exists. Please sign in instead or use a different email address.`;
        } else if (error.message.includes("Invalid email")) {
          errorTitle = "Invalid Email";
          errorMessage = "Please enter a valid email address.";
        } else if (error.message.includes("Password")) {
          errorTitle = "Password Error";
          errorMessage = "Please ensure your password meets all requirements.";
        } else if (
          error.message.includes("rate limit") ||
          error.message.includes("too many")
        ) {
          errorTitle = "Too Many Attempts";
          errorMessage =
            "Too many sign-up attempts. Please wait a few minutes before trying again.";
        }

        Alert.alert(errorTitle, errorMessage, [
          { text: "OK" },
          ...(error.message.includes("User already registered")
            ? [{ text: "Sign In Instead", onPress: onNavigateToSignIn }]
            : []),
        ]);
      } else {
        // Success - show inline success screen
        setSuccessEmail(email);
        setSignUpSuccess(true);
      }
    } catch (error: any) {
      setLoading(false);
      console.error("SignUp catch error:", error);

      // Handle network and unexpected errors
      let errorMessage = "An unexpected error occurred. Please try again.";

      if (!navigator.onLine) {
        errorMessage =
          "No internet connection. Please check your network and try again.";
      } else if (error.message.includes("fetch")) {
        errorMessage =
          "Unable to connect to our servers. Please check your internet connection and try again.";
      }

      Alert.alert("Connection Error", errorMessage);
    }
  };

  const handleResendEmail = async () => {
    try {
      setLoading(true);
      const { error } = await signUp(
        email,
        password,
        `${firstName.trim()} ${lastName.trim()}`
      );
      setLoading(false);

      if (!error) {
        Alert.alert(
          "Email Resent",
          `Verification email has been resent to ${email}`,
          [{ text: "OK" }]
        );
      } else {
        Alert.alert("Error", "Unable to resend email. Please try again later.");
      }
    } catch (error) {
      setLoading(false);
      Alert.alert("Error", "Unable to resend email. Please try again later.");
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {signUpSuccess ? (
        // Success Screen
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 20,
            backgroundColor: "#18192b",
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 40 }}>
            {/* Success Icon */}
            <View
              style={{
                width: 100,
                height: 100,
                borderRadius: 50,
                backgroundColor: "#10B981",
                justifyContent: "center",
                alignItems: "center",
                marginBottom: 30,
                shadowColor: "#10B981",
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 8,
              }}
            >
              <Text style={{ fontSize: 50, color: "#ffffff" }}>✓</Text>
            </View>

            <Text
              style={{
                fontSize: 28,
                fontWeight: "bold",
                color: "#FFB86B",
                marginBottom: 16,
                textAlign: "center",
              }}
            >
              Account Created Successfully!
            </Text>

            <Text
              style={{
                fontSize: 16,
                color: "#cac9df",
                textAlign: "center",
                lineHeight: 24,
                marginBottom: 30,
              }}
            >
              We've sent a verification link to:
            </Text>

            <View
              style={{
                backgroundColor: "#232345",
                padding: 16,
                borderRadius: 12,
                marginBottom: 30,
                borderWidth: 1,
                borderColor: "#414458",
              }}
            >
              <Text
                style={{
                  fontSize: 16,
                  color: "#FFB86B",
                  fontWeight: "600",
                  textAlign: "center",
                }}
              >
                {successEmail}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 14,
                color: "#9ca3af",
                textAlign: "center",
                lineHeight: 20,
                marginBottom: 40,
              }}
            >
              Please check your email (including spam folder) and click the
              verification link. The link will automatically open this app to
              complete your account setup.
            </Text>

            {/* Action Buttons */}
            <TouchableOpacity
              style={{
                backgroundColor: "#FFB86B",
                borderRadius: 12,
                padding: 18,
                alignItems: "center",
                marginBottom: 16,
                width: "100%",
                shadowColor: "#FFB86B",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 6,
              }}
              onPress={handleResendEmail}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#18192b" />
              ) : (
                <Text
                  style={{ color: "#18192b", fontSize: 16, fontWeight: "700" }}
                >
                  Resend Verification Email
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: "transparent",
                borderWidth: 2,
                borderColor: "#414458",
                borderRadius: 12,
                padding: 18,
                alignItems: "center",
                width: "100%",
              }}
              onPress={onNavigateToSignIn}
            >
              <Text
                style={{ color: "#cac9df", fontSize: 16, fontWeight: "600" }}
              >
                Continue to Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        // Regular Sign Up Form
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 20,
            backgroundColor: "#18192b",
          }}
        >
          <View style={{ alignItems: "center", marginBottom: 40 }}>
            <Text
              style={{
                fontSize: 32,
                fontWeight: "bold",
                color: "#FFB86B",
                marginBottom: 8,
              }}
            >
              Create Account
            </Text>
            <Text
              style={{ fontSize: 16, color: "#cac9df", textAlign: "center" }}
            >
              Join SideCar AI to start managing your finances
            </Text>
          </View>

          {/* First Name */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                marginBottom: 8,
                color: "#cac9df",
              }}
            >
              First Name
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: firstNameError ? "#ff4757" : "#414458",
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                backgroundColor: "#232345",
                color: "#ffffff",
              }}
              placeholder="Enter your first name"
              placeholderTextColor="#9ca3af"
              value={firstName}
              onChangeText={(text) => {
                setFirstName(text);
                if (firstNameError) validateFirstName(text);
              }}
              onBlur={() => validateFirstName(firstName)}
              autoCapitalize="words"
            />
            {firstNameError ? (
              <Text style={{ color: "#ff4757", fontSize: 14, marginTop: 4 }}>
                {firstNameError}
              </Text>
            ) : null}
          </View>

          {/* Last Name */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                marginBottom: 8,
                color: "#cac9df",
              }}
            >
              Last Name
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: lastNameError ? "#ff4757" : "#414458",
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                backgroundColor: "#232345",
                color: "#ffffff",
              }}
              placeholder="Enter your last name"
              placeholderTextColor="#9ca3af"
              value={lastName}
              onChangeText={(text) => {
                setLastName(text);
                if (lastNameError) validateLastName(text);
              }}
              onBlur={() => validateLastName(lastName)}
              autoCapitalize="words"
            />
            {lastNameError ? (
              <Text style={{ color: "#ff4757", fontSize: 14, marginTop: 4 }}>
                {lastNameError}
              </Text>
            ) : null}
          </View>

          {/* Email */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                marginBottom: 8,
                color: "#cac9df",
              }}
            >
              Email
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: emailError ? "#ff4757" : "#414458",
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                backgroundColor: "#232345",
                color: "#ffffff",
              }}
              placeholder="Enter your email"
              placeholderTextColor="#9ca3af"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (emailError) validateEmail(text);
              }}
              onBlur={() => validateEmail(email)}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {emailError ? (
              <Text style={{ color: "#ff4757", fontSize: 14, marginTop: 4 }}>
                {emailError}
              </Text>
            ) : null}
          </View>

          {/* Password */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                marginBottom: 8,
                color: "#cac9df",
              }}
            >
              Password
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: passwordError ? "#ff4757" : "#414458",
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                backgroundColor: "#232345",
                color: "#ffffff",
              }}
              placeholder="Enter your password"
              placeholderTextColor="#9ca3af"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (passwordError) validatePassword(text);
                if (confirmPassword && confirmPasswordError) {
                  validateConfirmPassword(confirmPassword);
                }
              }}
              onBlur={() => validatePassword(password)}
              secureTextEntry
            />
            {passwordError ? (
              <Text style={{ color: "#ff4757", fontSize: 14, marginTop: 4 }}>
                {passwordError}
              </Text>
            ) : (
              <Text style={{ color: "#9ca3af", fontSize: 12, marginTop: 4 }}>
                Must be at least 8 characters
              </Text>
            )}
          </View>

          {/* Confirm Password */}
          <View style={{ marginBottom: 30 }}>
            <Text
              style={{
                fontSize: 16,
                fontWeight: "600",
                marginBottom: 8,
                color: "#cac9df",
              }}
            >
              Confirm Password
            </Text>
            <TextInput
              style={{
                borderWidth: 1,
                borderColor: confirmPasswordError ? "#ff4757" : "#414458",
                borderRadius: 12,
                padding: 16,
                fontSize: 16,
                backgroundColor: "#232345",
                color: "#ffffff",
              }}
              placeholder="Confirm your password"
              placeholderTextColor="#9ca3af"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                if (confirmPasswordError) validateConfirmPassword(text);
              }}
              onBlur={() => validateConfirmPassword(confirmPassword)}
              secureTextEntry
            />
            {confirmPasswordError ? (
              <Text style={{ color: "#ff4757", fontSize: 14, marginTop: 4 }}>
                {confirmPasswordError}
              </Text>
            ) : confirmPassword && password && confirmPassword === password ? (
              <Text style={{ color: "#10B981", fontSize: 14, marginTop: 4 }}>
                ✓ Passwords match
              </Text>
            ) : null}
          </View>

          <TouchableOpacity
            style={{
              backgroundColor: loading ? "#8B5A2B" : "#FFB86B",
              borderRadius: 12,
              padding: 18,
              alignItems: "center",
              marginBottom: 20,
              opacity: loading ? 0.7 : 1,
              shadowColor: "#FFB86B",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 6,
            }}
            onPress={handleSignUp}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#18192b" />
            ) : (
              <Text
                style={{ color: "#18192b", fontSize: 18, fontWeight: "700" }}
              >
                Create Account
              </Text>
            )}
          </TouchableOpacity>

          <SocialAuthButtons />

          {onNavigateToSignIn && (
            <TouchableOpacity
              onPress={onNavigateToSignIn}
              style={{ alignItems: "center", marginTop: 20, padding: 16 }}
            >
              <Text style={{ color: "#cac9df", fontSize: 16 }}>
                Already have an account?{" "}
                <Text style={{ color: "#FFB86B", fontWeight: "600" }}>
                  Sign In
                </Text>
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
};
