import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Alert, Platform, Linking } from "react-native";

const LOCATION_TASK_NAME = "background-location-task";

// Background task definition
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  console.log("🧪 Background task triggered");

  if (error) {
    console.error("❌ Location task error:", error);
    return;
  }

  if (!data || !data.locations || data.locations.length === 0) {
    console.warn("⚠️ No location data received in background task");
    return;
  }

  const location = data.locations[0];
  console.log("📍 Background location received:", location);

  try {
    const token = await AsyncStorage.getItem("accessToken");

    if (!token) {
      console.warn("⚠️ No token found for background location update");
      return;
    }

    // 🔍 Step 1: Check active loads before sending location
    const activeRes = await fetch(
      "https://daniyal4413.pythonanywhere.com/api/driver/active-loads/",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (!activeRes.ok) {
      console.error("❌ Failed to check active loads:", activeRes.status);
      return;
    }

    const activeData = await activeRes.json();
    if (!activeData.hasActiveLoads) {
      console.log("⏸️ Skipping location send — no active loads");
      return;
    }

    // ✅ Step 2: Send location only if active loads exist
    await fetch("https://daniyal4413.pythonanywhere.com/api/send-location-stamps", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "ngrok-skip-browser-warning": "true",
      },
      body: JSON.stringify({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        timestamp: location.timestamp,
      }),
    });

    console.log("✅ Location sent:", location.coords);
  } catch (err) {
    console.error("❌ Failed to send location:", err);
  }
});

// Start background tracking
export async function startLocationUpdates() {
  try {
    const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
    console.log("🔍 Foreground permission status:", fgStatus);

    if (fgStatus !== "granted") {
      Alert.alert("Permission Denied", "Foreground location is required.");
      return;
    }

    const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
    console.log("🔍 Background permission status:", bgStatus);

    if (bgStatus !== "granted") {
      Alert.alert(
        "Background Permission Needed",
        "To track your location continuously, please allow 'All the time' access in settings.",
        [
          {
            text: "Open Settings",
            onPress: () => {
              if (Platform.OS === "android") {
                Linking.openSettings();
              }
            },
          },
          { text: "Cancel", style: "cancel" },
        ]
      );
      return;
    }

    const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    console.log("ℹ️ Already started:", hasStarted);

    if (!hasStarted) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.High,
        timeInterval: 15000,
        distanceInterval: 0,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: "Tracking location",
          notificationBody: "Location is being used in the background.",
        },
        pausesUpdatesAutomatically: false,
      });

      console.log("✅ Background location tracking started");
      Alert.alert("Success", "Location tracking service started.");
    } else {
      console.log("ℹ️ Background tracking already running");
      Alert.alert("Info", "Location tracking is already running.");
    }
  } catch (error) {
    console.error("❌ Error starting location updates:", error);
    Alert.alert("Error", "Failed to start location tracking.");
  }
}

// Stop tracking
export async function stopLocationUpdates() {
  try {
    const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (hasStarted) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
      console.log("🛑 Location tracking stopped.");
      Alert.alert("Stopped", "Location tracking has been stopped.");
    } else {
      console.log("ℹ️ Location tracking was not active.");
    }
  } catch (error) {
    console.error("❌ Failed to stop location updates:", error);
  }
}




