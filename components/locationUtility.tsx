import * as TaskManager from "expo-task-manager";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";

const LOCATION_TASK_NAME = "BACKGROUND_LOCATION_WITH_LOADS";

// Store loadIds globally so TaskManager can access them
let trackedLoadIds: number[] = [];

export const startLocationTrackingWithLoadIds = async (loadIds: number[]) => {
  trackedLoadIds = loadIds;

  const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
  const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();

  if (fgStatus !== "granted" || bgStatus !== "granted") {
    console.warn("Location permission not granted.");
    return;
  }

  const alreadyStarted  = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  if (!alreadyStarted) {
    await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
      accuracy: Location.Accuracy.High,
      timeInterval: 15000, // every 15s
      distanceInterval: 50, // or when moved 50m
      showsBackgroundLocationIndicator: true,
      foregroundService: {
        notificationTitle: "Tracking Loads",
        notificationBody: "Location updates running in background.",
        notificationColor: "#6200ea",
      },
    });
  }
};

export const stopLocationTracking = async () => {
  const started = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
  if (started) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
  }
};

TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error("Background location error:", error);
    return;
  }

  const { locations } = data as any;
  const location = locations[0];
  if (!location || trackedLoadIds.length === 0) return;

  const { latitude, longitude, timestamp } = location.coords;

  try {
    const token = await AsyncStorage.getItem("accessToken");

    await axios.post(
      "https://daniyal4413.pythonanywhere.com/api/location-update/",
      {
        load_ids: trackedLoadIds,
        latitude,
        longitude,
        timestamp,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("Sent background location with load IDs:", trackedLoadIds);
  } catch (err) {
    console.error("Error sending background location:", err);
  }
});






