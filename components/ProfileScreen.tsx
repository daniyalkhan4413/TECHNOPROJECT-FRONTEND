import React, { useEffect, useState } from "react";
import { View, StyleSheet, Alert, ScrollView } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import {
  Card,
  Text,
  ActivityIndicator,
  Button,
  Divider,
} from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StackParamList } from "../types/navigationTypes";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "../theme/colors";

type ProfileScreenNavigationProp = NativeStackNavigationProp<
  StackParamList,
  "HomeScreen"
>;

interface DriverDataType {
  phone_number: string;
  email: string;
}

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [loading, setLoading] = useState(true);
  const [driverData, setDriverData] = useState<DriverDataType>({
    phone_number: "",
    email: "",
  });

  useEffect(() => {
    const fetchDriverData = async () => {
      try {
        const token = await AsyncStorage.getItem("accessToken");

        if (!token) {
          Alert.alert("Error", "No token found. Please log in again.");
          navigation.replace("Login");
          return;
        }

        const response = await axios.get(
          "https://daniyal4413.pythonanywhere.com/api/driver/profile/",
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setDriverData(response.data);
      } catch (error: any) {
        Alert.alert(
          "Error",
          error.response?.data?.detail || "Failed to load profile."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDriverData();
  }, [navigation]);

  const handleLogout = async () => {
    Alert.alert(
      "Confirm Logout",
      "Are you sure you want to sign out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem("accessToken");
              await AsyncStorage.removeItem("refreshToken");
              navigation.replace("Login");
            } catch {
              Alert.alert("Logout Failed", "Unable to clear session.");
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.heading}>Profile</Text>
        <Text style={styles.subheading}>Manage your account</Text>
      </View>

      {/* Profile Card */}
      <Card style={styles.profileCard}>
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrapper}>
            <MaterialCommunityIcons
              name="account"
              size={48}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.driverTitle}>Driver Account</Text>
          <Text style={styles.driverEmail}>{driverData.email}</Text>
        </View>
      </Card>

      {/* Contact Info Card */}
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons
            name="card-account-details-outline"
            size={20}
            color={Colors.textSecondary}
          />
          <Text style={styles.cardTitle}>Contact Information</Text>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.infoItem}>
          <View style={styles.infoIconWrapper}>
            <MaterialCommunityIcons
              name="email-outline"
              size={20}
              color={Colors.primary}
            />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Email Address</Text>
            <Text style={styles.infoValue}>{driverData.email || "Not set"}</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <View style={styles.infoIconWrapper}>
            <MaterialCommunityIcons
              name="phone-outline"
              size={20}
              color={Colors.primary}
            />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Phone Number</Text>
            <Text style={styles.infoValue}>
              {driverData.phone_number || "Not set"}
            </Text>
          </View>
        </View>
      </Card>

      {/* App Info Card */}
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <MaterialCommunityIcons
            name="information-outline"
            size={20}
            color={Colors.textSecondary}
          />
          <Text style={styles.cardTitle}>App Information</Text>
        </View>
        <Divider style={styles.divider} />

        <View style={styles.infoItem}>
          <View style={styles.infoIconWrapper}>
            <MaterialCommunityIcons
              name="cellphone"
              size={20}
              color={Colors.primary}
            />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>App Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
        </View>

        <View style={styles.infoItem}>
          <View style={styles.infoIconWrapper}>
            <MaterialCommunityIcons
              name="truck-fast-outline"
              size={20}
              color={Colors.primary}
            />
          </View>
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Service</Text>
            <Text style={styles.infoValue}>ROUTIO</Text>
          </View>
        </View>
      </Card>

      {/* Logout Button */}
      <Button
        mode="outlined"
        onPress={handleLogout}
        style={styles.logoutButton}
        contentStyle={styles.logoutButtonContent}
        labelStyle={styles.logoutButtonLabel}
        icon="logout"
        textColor={Colors.error}
      >
        Sign Out
      </Button>

      {/* Footer */}
      <Text style={styles.footerText}>Made in Pakistan</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    padding: Spacing.lg,
    paddingBottom: 100,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  loadingText: {
    marginTop: Spacing.md,
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  header: {
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  heading: {
    ...Typography.h2,
    color: Colors.textPrimary,
  },
  subheading: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  profileCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    ...Shadows.md,
    overflow: "hidden",
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.primarySoft,
  },
  avatarWrapper: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.md,
    ...Shadows.sm,
  },
  driverTitle: {
    ...Typography.h4,
    color: Colors.textPrimary,
  },
  driverEmail: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    padding: Spacing.lg,
    ...Shadows.sm,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  cardTitle: {
    ...Typography.bodySemibold,
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
  },
  divider: {
    backgroundColor: Colors.borderLight,
    marginBottom: Spacing.lg,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  infoIconWrapper: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  infoContent: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  infoLabel: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  infoValue: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  logoutButton: {
    borderRadius: BorderRadius.md,
    borderColor: Colors.error,
    borderWidth: 1.5,
    marginTop: Spacing.md,
  },
  logoutButtonContent: {
    paddingVertical: Spacing.sm,
  },
  logoutButtonLabel: {
    ...Typography.bodySemibold,
  },
  footerText: {
    marginTop: Spacing.xxl,
    textAlign: "center",
    color: Colors.textMuted,
    ...Typography.small,
  },
});

export default ProfileScreen;






