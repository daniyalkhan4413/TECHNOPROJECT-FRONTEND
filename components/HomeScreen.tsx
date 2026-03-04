import React, { useState, useEffect } from "react";
import {
  SafeAreaView,
  StyleSheet,
  View,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { BottomNavigation } from "react-native-paper";
import ShipmentList from "./LoadsList";
import ProfileScreen from "./ProfileScreen";
import DeliveredLoadList from "./DeliveredLoads";
import MarketplaceLoads from "./MarketplaceLoads";
import { startLocationUpdates } from "../locationService";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Colors, Shadows } from "../theme/colors";

const LoadsRoute = () => <ShipmentList />;
const MarketRoute = () => <MarketplaceLoads />;
const ProfileRoute = () => <ProfileScreen />;
const CompletedLoadsRoute = () => <DeliveredLoadList />;

const HomeScreen: React.FC = () => {
  const [index, setIndex] = useState<number>(1);
  const [trackingStarted, setTrackingStarted] = useState<boolean>(false);

  const [routes] = useState([
    {
      key: "completedloads",
      title: "Delivered",
      focusedIcon: "check-circle",
      unfocusedIcon: "check-circle-outline",
    },
    {
      key: "loads",
      title: "Active",
      focusedIcon: "truck-fast",
      unfocusedIcon: "truck-fast-outline",
    },
    {
      key: "market",
      title: "Market",
      focusedIcon: "storefront",
      unfocusedIcon: "storefront-outline",
    },
    {
      key: "profile",
      title: "Profile",
      focusedIcon: "account-circle",
      unfocusedIcon: "account-circle-outline",
    },
  ]);

  const renderScene = BottomNavigation.SceneMap({
    loads: LoadsRoute,
    market: MarketRoute,
    profile: ProfileRoute,
    completedloads: CompletedLoadsRoute,
  });

  // Refresh token
  useEffect(() => {
    const refreshToken = async () => {
      try {
        const storedRefresh = await AsyncStorage.getItem("refreshToken");
        if (!storedRefresh) return;

        const res = await axios.post(
          "https://daniyal4413.pythonanywhere.com/api/token/refresh/",
          { refresh: storedRefresh }
        );

        await AsyncStorage.setItem("accessToken", res.data.access);
      } catch {
        Alert.alert("Session expired", "Please log in again.");
        await AsyncStorage.multiRemove(["accessToken", "refreshToken"]);
      }
    };

    refreshToken();
  }, []);

  useEffect(() => {
    if (!trackingStarted) {
      Alert.alert(
        "Enable Location Tracking",
        "Location tracking is required while performing loads. Start tracking now?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Start Tracking", onPress: handleStartTracking },
        ]
      );
    }
  }, [index]);

  const handleStartTracking = async () => {
    try {
      await startLocationUpdates();
      setTrackingStarted(true);
    } catch (error) {
      console.error("Failed to start tracking:", error);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.content}>
          <BottomNavigation
            navigationState={{ index, routes }}
            onIndexChange={setIndex}
            renderScene={renderScene}
            shifting={false}
            activeColor={Colors.primary}
            inactiveColor={Colors.textSecondary}
            barStyle={styles.navBar}
            activeIndicatorStyle={styles.activeIndicator}
            sceneAnimationType="opacity"
            safeAreaInsets={{ bottom: 0 }}
            theme={{
              colors: {
                secondaryContainer: Colors.primarySoft,
              },
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  navBar: {
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    height: 68,
    paddingBottom: Platform.OS === "ios" ? 8 : 4,
    ...Shadows.sm,
  },
  activeIndicator: {
    backgroundColor: Colors.primarySoft,
  },
});

export default HomeScreen;






