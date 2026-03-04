import React, { useEffect, useState } from "react";
import { View, StyleSheet } from "react-native";
import * as Location from "expo-location";
import { Text, Card, ActivityIndicator } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "../theme/colors";

const LocationTracker: React.FC = () => {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const sendLocationData = async (latitude: number, longitude: number) => {
      try {
        const response = await fetch(
          "https://daniyal4413.pythonanywhere.com/postgeolocation/",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              latitude: latitude,
              longitude: longitude,
            }),
          }
        );

        const result = await response.json();
        console.log("Location data posted:", result);
      } catch (error) {
        console.error("Error posting location data:", error);
      }
    };

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied.");
        return;
      }

      const subscriber = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (loc) => {
          console.log(
            `Latitude: ${loc.coords.latitude}, Longitude: ${loc.coords.longitude}, Accuracy: ${loc.coords.accuracy} meters`
          );
          setLocation(loc);
          sendLocationData(loc.coords.latitude, loc.coords.longitude);
        }
      );

      return () => subscriber.remove();
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconWrapper}>
            <MaterialCommunityIcons
              name="map-marker-radius"
              size={28}
              color={Colors.primary}
            />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.cardTitle}>GPS Location</Text>
            <Text style={styles.cardSubtitle}>Real-time tracking</Text>
          </View>
          {location && (
            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Active</Text>
            </View>
          )}
        </View>

        <View style={styles.divider} />

        {errorMsg ? (
          <View style={styles.errorContainer}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={48}
              color={Colors.error}
            />
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        ) : location ? (
          <View style={styles.locationData}>
            <View style={styles.dataRow}>
              <View style={styles.dataIconWrapper}>
                <MaterialCommunityIcons
                  name="latitude"
                  size={18}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.dataContent}>
                <Text style={styles.dataLabel}>Latitude</Text>
                <Text style={styles.dataValue}>
                  {location.coords.latitude.toFixed(6)}
                </Text>
              </View>
            </View>

            <View style={styles.dataRow}>
              <View style={styles.dataIconWrapper}>
                <MaterialCommunityIcons
                  name="longitude"
                  size={18}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.dataContent}>
                <Text style={styles.dataLabel}>Longitude</Text>
                <Text style={styles.dataValue}>
                  {location.coords.longitude.toFixed(6)}
                </Text>
              </View>
            </View>

            <View style={styles.dataRow}>
              <View style={styles.dataIconWrapper}>
                <MaterialCommunityIcons
                  name="crosshairs-gps"
                  size={18}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.dataContent}>
                <Text style={styles.dataLabel}>Accuracy</Text>
                <Text style={styles.dataValue}>
                  {location.coords.accuracy?.toFixed(1)} meters
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Acquiring GPS signal...</Text>
          </View>
        )}
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: "center",
    padding: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
    overflow: "hidden",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
  },
  iconWrapper: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  headerText: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  cardTitle: {
    ...Typography.h4,
    color: Colors.textPrimary,
  },
  cardSubtitle: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.successLight,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.accent,
    marginRight: Spacing.xs,
  },
  statusText: {
    ...Typography.smallMedium,
    color: Colors.accent,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
  },
  locationData: {
    padding: Spacing.lg,
  },
  dataRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.md,
  },
  dataIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  dataContent: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  dataLabel: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  dataValue: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  errorContainer: {
    padding: Spacing.xxl,
    alignItems: "center",
  },
  errorText: {
    marginTop: Spacing.md,
    ...Typography.body,
    color: Colors.error,
    textAlign: "center",
  },
  loadingContainer: {
    padding: Spacing.xxl,
    alignItems: "center",
  },
  loadingText: {
    marginTop: Spacing.md,
    ...Typography.caption,
    color: Colors.textSecondary,
  },
});

export default LocationTracker;




