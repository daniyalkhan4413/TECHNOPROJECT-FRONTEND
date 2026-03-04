import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import {
  TextInput,
  Button,
  Text,
  ActivityIndicator,
} from "react-native-paper";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { StackParamList } from "../types/navigationTypes";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "../theme/colors";

type LoginScreenNavigationProp = NativeStackNavigationProp<StackParamList, "Login">;

const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [secureEntry, setSecureEntry] = useState(true);

  useEffect(() => {
    const checkToken = async () => {
      const token = await AsyncStorage.getItem("accessToken");
      if (token) navigation.replace("HomeScreen");
    };
    checkToken();
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Validation Error", "Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(
        "https://daniyal4413.pythonanywhere.com/api/token/",
        { email, password }
      );
      const { access, refresh } = res.data;
      await AsyncStorage.setItem("accessToken", access);
      await AsyncStorage.setItem("refreshToken", refresh);
      navigation.replace("HomeScreen");
    } catch (error: any) {
      const message =
        error.response?.data?.detail ||
        "Login failed. Please check your credentials.";
      Alert.alert("Login Error", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.innerContainer}>
        {/* Logo Section */}
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>ROUTIO</Text>
          <Text style={styles.subLogoText}>Made in Pakistan</Text>
        </View>

        {/* Welcome Text */}
        <View style={styles.welcomeContainer}>
          <Text style={styles.welcomeTitle}>Welcome back</Text>
          <Text style={styles.welcomeSubtitle}>Sign in to continue tracking</Text>
        </View>

        {/* Input Fields */}
        <View style={styles.inputContainer}>
          <TextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            mode="outlined"
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            outlineStyle={styles.inputOutline}
            outlineColor={Colors.border}
            activeOutlineColor={Colors.primary}
            left={<TextInput.Icon icon="email-outline" color={Colors.textSecondary} />}
          />
          
          <TextInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            mode="outlined"
            secureTextEntry={secureEntry}
            autoCapitalize="none"
            style={styles.input}
            outlineStyle={styles.inputOutline}
            outlineColor={Colors.border}
            activeOutlineColor={Colors.primary}
            left={<TextInput.Icon icon="lock-outline" color={Colors.textSecondary} />}
            right={
              <TextInput.Icon
                icon={secureEntry ? "eye-off-outline" : "eye-outline"}
                color={Colors.textSecondary}
                onPress={() => setSecureEntry(!secureEntry)}
              />
            }
          />
        </View>

        {/* Login Button */}
        <Button
          mode="contained"
          onPress={handleLogin}
          style={styles.button}
          contentStyle={styles.buttonContent}
          labelStyle={styles.buttonLabel}
          disabled={loading}
          buttonColor={Colors.primary}
        >
          {loading ? "Signing in..." : "Sign In"}
        </Button>

        {/* Footer */}
        <Text style={styles.footerText}>Made in Pakistan</Text>
      </View>

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingTitle}>Signing you in</Text>
            <Text style={styles.loadingText}>Securing your session...</Text>
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  innerContainer: {
    flex: 1,
    paddingHorizontal: Spacing.xxl,
    justifyContent: "center",
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: Spacing.xxxl,
  },
  logoText: {
    ...Typography.h1,
    color: Colors.primary,
    letterSpacing: 2,
  },
  subLogoText: {
    ...Typography.captionMedium,
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginTop: 2,
  },
  welcomeContainer: {
    marginBottom: Spacing.xxl,
  },
  welcomeTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    textAlign: "center",
  },
  welcomeSubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
    marginTop: Spacing.xs,
  },
  inputContainer: {
    marginBottom: Spacing.lg,
  },
  input: {
    backgroundColor: Colors.white,
    marginBottom: Spacing.lg,
  },
  inputOutline: {
    borderRadius: BorderRadius.md,
  },
  button: {
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    ...Shadows.sm,
  },
  buttonContent: {
    paddingVertical: Spacing.sm,
  },
  buttonLabel: {
    ...Typography.bodySemibold,
    color: Colors.white,
  },
  footerText: {
    marginTop: Spacing.xxxl,
    textAlign: "center",
    color: Colors.textMuted,
    ...Typography.small,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  loadingBox: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.xxxl + Spacing.lg,
    paddingVertical: Spacing.xxxl,
    borderRadius: BorderRadius.xl,
    alignItems: "center",
    minWidth: 260,
    ...Shadows.lg,
  },
  loadingTitle: {
    marginTop: Spacing.lg,
    color: Colors.textPrimary,
    ...Typography.h4,
  },
  loadingText: {
    marginTop: Spacing.xs,
    color: Colors.textSecondary,
    ...Typography.caption,
  },
});

export default LoginScreen;






