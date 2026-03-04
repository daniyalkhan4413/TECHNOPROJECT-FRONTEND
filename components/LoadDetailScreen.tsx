import React, { useEffect, useState } from "react";
import { View, StyleSheet, Alert, ScrollView, Image, TouchableOpacity } from "react-native";
import {
  Text,
  Card,
  ActivityIndicator,
  Button,
  Divider,
} from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { RouteProp, useRoute } from "@react-navigation/native";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "../theme/colors";

type ShipmentDetail = {
  id: string;
  load_number: string;
  pickup_city: string;
  dropoff_city: string;
  milage: number | null;
  pickup_date?: string;
  dropoff_date?: string;
  status: string;
};

type RootStackParamList = {
  LoadDetailScreen: { loadId: number };
};

const STATUS_STEPS = [
  { key: "assigned", label: "Assigned", icon: "clipboard-check-outline" },
  { key: "tracking_started", label: "Tracking", icon: "map-marker-path" },
  { key: "arrived_at_pickup", label: "At Pickup", icon: "package-variant" },
  { key: "in_transit", label: "In Transit", icon: "truck-fast" },
  { key: "arrived_at_delivery", label: "At Delivery", icon: "map-marker-check" },
  { key: "delivered", label: "Delivered", icon: "check-circle" },
];

const LoadDetailScreen: React.FC = () => {
  const route = useRoute<RouteProp<RootStackParamList, "LoadDetailScreen">>();
  const { loadId } = route.params;

  const [shipmentDetails, setShipmentDetails] = useState<ShipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [trackingInProgress, setTrackingInProgress] = useState(false);
  const [pickupImages, setPickupImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const pickImages = async () => {
    try {
      if (pickupImages.length >= 5) {
        Alert.alert("Limit Reached", "You can upload max 5 images.");
        return;
      }

      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission Denied", "Need gallery permission.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        selectionLimit: 5 - pickupImages.length,
        quality: 0.7,
      });

      if (!result.canceled) {
        const selected = result.assets.map((a) => a.uri);
        setPickupImages((prev) => [...prev, ...selected]);
      }
    } catch (error) {
      Alert.alert("Error", "Failed to pick images.");
    }
  };

  const removeImage = (index: number) => {
    setPickupImages((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadPickupImages = async () => {
    if (pickupImages.length === 0) {
      Alert.alert("No Images", "Upload at least 1 image.");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("loadId", loadId.toString());

      pickupImages.forEach((uri, index) => {
        formData.append("images", {
          uri,
          type: "image/jpeg",
          name: `photo_${index}.jpg`,
        } as any);
      });

      const token = await AsyncStorage.getItem("accessToken");

      const res = await axios.post(
        "https://daniyal4413.pythonanywhere.com/api/loads/upload-images/",
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        }
      );
      Alert.alert("Success", "Images uploaded successfully!");

      if (res.data.uploaded_images) {
        setPickupImages(res.data.uploaded_images);
      }
    } catch (error: any) {
      Alert.alert("Error", "Failed to upload images.");
    } finally {
      setUploading(false);
    }
  };

  const fetchShipmentDetails = async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");

      const response = await axios.get(
        `https://daniyal4413.pythonanywhere.com/api/getloaddetail?loadId=${loadId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setShipmentDetails({
        ...response.data,
        status: response.data.status || "assigned",
      });
    } catch (error: any) {
      Alert.alert("Error", "Failed to fetch shipment details.");
    } finally {
      setLoading(false);
    }
  };

  const requestLocationPermission = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    return status === "granted";
  };

  const getCurrentLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({});
      return location.coords;
    } catch {
      return null;
    }
  };

  const startTracking = async () => {
    setTrackingInProgress(true);

    const permission = await requestLocationPermission();
    if (!permission) {
      Alert.alert("Permission Required", "Location is required.");
      setTrackingInProgress(false);
      return;
    }

    const location = await getCurrentLocation();
    if (!location) {
      Alert.alert("Error", "Failed to get location.");
      setTrackingInProgress(false);
      return;
    }

    try {
      const token = await AsyncStorage.getItem("accessToken");

      await axios.get(
        `https://daniyal4413.pythonanywhere.com/api/starttracking?loadId=${loadId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert("Success", "Tracking started!");
      setShipmentDetails((prev) =>
        prev ? { ...prev, status: "tracking_started" } : prev
      );
    } catch {
      Alert.alert("Error", "Failed to start tracking.");
    } finally {
      setTrackingInProgress(false);
    }
  };

  const markAsArrivedPickup = async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");

      await axios.post(
        `https://daniyal4413.pythonanywhere.com/api/mark-arrived`,
        { loadId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert("Success", "Arrived at Pickup");
      setShipmentDetails((prev) =>
        prev ? { ...prev, status: "arrived_at_pickup" } : prev
      );
    } catch {
      Alert.alert("Error", "Failed to update status.");
    }
  };

  const markInTransit = async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");

      await axios.post(
        `https://daniyal4413.pythonanywhere.com/api/mark-intransit`,
        { loadId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert("Success", "Marked In Transit");
      setShipmentDetails((prev) =>
        prev ? { ...prev, status: "in_transit" } : prev
      );
    } catch {
      Alert.alert("Error", "Failed to update status.");
    }
  };

  const markArrivedAtDelivery = async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");

      await axios.post(
        `https://daniyal4413.pythonanywhere.com/api/mark-delivered`,
        { loadId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert("Success", "Arrived at Delivery");
      setShipmentDetails((prev) =>
        prev ? { ...prev, status: "arrived_at_delivery" } : prev
      );
    } catch {
      Alert.alert("Error", "Failed to update status.");
    }
  };

  const markAsDeliveredFinal = async () => {
    try {
      const token = await AsyncStorage.getItem("accessToken");

      await axios.post(
        `https://daniyal4413.pythonanywhere.com/api/mark-final-delivered`,
        { loadId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      Alert.alert("Success", "Load Delivered Successfully!");
      setShipmentDetails((prev) =>
        prev ? { ...prev, status: "delivered" } : prev
      );
    } catch {
      Alert.alert("Error", "Failed to update status.");
    }
  };

  useEffect(() => {
    fetchShipmentDetails();
  }, [loadId]);

  const getCurrentStepIndex = () => {
    if (!shipmentDetails) return 0;
    const index = STATUS_STEPS.findIndex((s) => s.key === shipmentDetails.status);
    return index >= 0 ? index : 0;
  };

  const renderProgressIndicator = () => {
    const currentIndex = getCurrentStepIndex();

    return (
      <View style={styles.progressContainer}>
        {STATUS_STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isLast = index === STATUS_STEPS.length - 1;

          return (
            <View key={step.key} style={styles.progressStep}>
              <View style={styles.progressIconRow}>
                <View
                  style={[
                    styles.progressCircle,
                    isCompleted && styles.progressCircleCompleted,
                    isCurrent && styles.progressCircleCurrent,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={step.icon as any}
                    size={16}
                    color={
                      isCompleted || isCurrent
                        ? Colors.white
                        : Colors.textMuted
                    }
                  />
                </View>
                {!isLast && (
                  <View
                    style={[
                      styles.progressLine,
                      isCompleted && styles.progressLineCompleted,
                    ]}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.progressLabel,
                  (isCompleted || isCurrent) && styles.progressLabelActive,
                ]}
                numberOfLines={1}
              >
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderNextActionButton = () => {
    if (!shipmentDetails) return null;

    const buttonConfig: Record<string, { text: string; onPress: () => void; icon: string }> = {
      assigned: { text: "Start Tracking", onPress: startTracking, icon: "play-circle-outline" },
      tracking_started: { text: "Arrived at Pickup", onPress: markAsArrivedPickup, icon: "package-variant" },
      arrived_at_pickup: { text: "Start Transit", onPress: markInTransit, icon: "truck-fast" },
      in_transit: { text: "Arrived at Delivery", onPress: markArrivedAtDelivery, icon: "map-marker-check" },
      arrived_at_delivery: { text: "Mark Delivered", onPress: markAsDeliveredFinal, icon: "check-circle" },
    };

    const config = buttonConfig[shipmentDetails.status];

    if (shipmentDetails.status === "delivered") {
      return (
        <View style={styles.deliveredBanner}>
          <MaterialCommunityIcons
            name="check-circle"
            size={28}
            color={Colors.accent}
          />
          <Text style={styles.deliveredText}>Load Delivered Successfully</Text>
        </View>
      );
    }

    if (!config) return null;

    return (
      <Button
        mode="contained"
        onPress={config.onPress}
        loading={trackingInProgress}
        disabled={trackingInProgress}
        style={styles.actionButton}
        contentStyle={styles.actionButtonContent}
        labelStyle={styles.actionButtonLabel}
        icon={config.icon}
        buttonColor={Colors.primary}
      >
        {config.text}
      </Button>
    );
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading shipment details...</Text>
      </View>
    );
  }

  if (!shipmentDetails) {
    return (
      <View style={styles.loaderContainer}>
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={48}
          color={Colors.textMuted}
        />
        <Text style={styles.errorText}>Shipment not found</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.background }}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Header Card */}
        <Card style={styles.headerCard}>
          <View style={styles.headerContent}>
            <View style={styles.headerIcon}>
              <MaterialCommunityIcons
                name="truck-fast-outline"
                size={28}
                color={Colors.primary}
              />
            </View>
            <View style={styles.headerInfo}>
              <Text style={styles.loadNumber}>Load #{shipmentDetails.load_number}</Text>
              <Text style={styles.loadId}>ID: {shipmentDetails.id}</Text>
            </View>
          </View>
        </Card>

        {/* Progress Indicator */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons
              name="progress-check"
              size={20}
              color={Colors.textSecondary}
            />
            <Text style={styles.cardTitle}>Delivery Progress</Text>
          </View>
          <Divider style={styles.divider} />
          {renderProgressIndicator()}
        </Card>

        {/* Route Details */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons
              name="map-marker-path"
              size={20}
              color={Colors.textSecondary}
            />
            <Text style={styles.cardTitle}>Route Details</Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.routeContainer}>
            <View style={styles.routePoint}>
              <View style={[styles.routeMarker, { backgroundColor: Colors.primarySoft }]}>
                <MaterialCommunityIcons
                  name="circle-outline"
                  size={16}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.routeInfo}>
                <Text style={styles.routeLabel}>Pickup Location</Text>
                <Text style={styles.routeValue}>{shipmentDetails.pickup_city}</Text>
              </View>
            </View>

            <View style={styles.routeConnector}>
              <View style={styles.routeDashedLine} />
            </View>

            <View style={styles.routePoint}>
              <View style={[styles.routeMarker, { backgroundColor: Colors.successLight }]}>
                <MaterialCommunityIcons
                  name="map-marker"
                  size={16}
                  color={Colors.accent}
                />
              </View>
              <View style={styles.routeInfo}>
                <Text style={styles.routeLabel}>Drop-off Location</Text>
                <Text style={styles.routeValue}>{shipmentDetails.dropoff_city}</Text>
              </View>
            </View>

            <View style={styles.distanceRow}>
              <MaterialCommunityIcons
                name="map-marker-distance"
                size={18}
                color={Colors.textSecondary}
              />
              <Text style={styles.distanceText}>
                {shipmentDetails.milage != null
                  ? `${(shipmentDetails.milage ).toFixed(1)} KM`
                  : "N/A"}
              </Text>
            </View>
          </View>
        </Card>

        {/* Photo Upload Section */}
        <Card style={styles.card}>
          <View style={styles.cardHeader}>
            <MaterialCommunityIcons
              name="camera-outline"
              size={20}
              color={Colors.textSecondary}
            />
            <Text style={styles.cardTitle}>Pickup Photos</Text>
          </View>
          <Divider style={styles.divider} />

          <Text style={styles.photoHelper}>
            Upload up to 5 photos of the pickup
          </Text>

          <View style={styles.imageGrid}>
            {pickupImages.length < 5 && (
              <TouchableOpacity
                style={styles.addImageButton}
                onPress={pickImages}
                activeOpacity={0.7}
              >
                <MaterialCommunityIcons
                  name="camera-plus-outline"
                  size={28}
                  color={Colors.primary}
                />
                <Text style={styles.addImageText}>Add Photo</Text>
              </TouchableOpacity>
            )}

            {pickupImages.map((uri, index) => (
              <View key={index} style={styles.imageWrapper}>
                <Image source={{ uri }} style={styles.previewImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeImage(index)}
                >
                  <MaterialCommunityIcons
                    name="close-circle"
                    size={22}
                    color={Colors.error}
                  />
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {pickupImages.length > 0 && (
            <Button
              mode="contained"
              onPress={uploadPickupImages}
              style={styles.uploadButton}
              contentStyle={styles.uploadButtonContent}
              icon="cloud-upload-outline"
              buttonColor={Colors.primary}
            >
              Upload {pickupImages.length} Photo{pickupImages.length > 1 ? "s" : ""}
            </Button>
          )}
        </Card>

        {/* Action Button */}
        {renderNextActionButton()}
      </ScrollView>

      {/* Uploading Overlay */}
      {uploading && (
        <View style={styles.overlay}>
          <View style={styles.overlayBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.overlayText}>Uploading photos...</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: 40,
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
  errorText: {
    marginTop: Spacing.md,
    ...Typography.body,
    color: Colors.textSecondary,
  },
  headerCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    ...Shadows.md,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
  },
  headerIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  headerInfo: {
    marginLeft: Spacing.lg,
    flex: 1,
  },
  loadNumber: {
    ...Typography.h3,
    color: Colors.textPrimary,
  },
  loadId: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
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
  progressContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xs,
  },
  progressStep: {
    alignItems: "center",
    flex: 1,
  },
  progressIconRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  progressCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.borderLight,
    justifyContent: "center",
    alignItems: "center",
  },
  progressCircleCompleted: {
    backgroundColor: Colors.accent,
  },
  progressCircleCurrent: {
    backgroundColor: Colors.primary,
  },
  progressLine: {
    height: 2,
    flex: 1,
    backgroundColor: Colors.borderLight,
    marginHorizontal: -2,
  },
  progressLineCompleted: {
    backgroundColor: Colors.accent,
  },
  progressLabel: {
    ...Typography.small,
    color: Colors.textMuted,
    marginTop: Spacing.xs,
    textAlign: "center",
  },
  progressLabelActive: {
    color: Colors.textPrimary,
    fontWeight: "500",
  },
  routeContainer: {
    paddingHorizontal: Spacing.xs,
  },
  routePoint: {
    flexDirection: "row",
    alignItems: "center",
  },
  routeMarker: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    justifyContent: "center",
    alignItems: "center",
  },
  routeInfo: {
    marginLeft: Spacing.md,
    flex: 1,
  },
  routeLabel: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  routeValue: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  routeConnector: {
    marginLeft: 18,
    paddingVertical: Spacing.sm,
  },
  routeDashedLine: {
    width: 2,
    height: 24,
    backgroundColor: Colors.border,
  },
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  distanceText: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
  },
  photoHelper: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
  },
  imageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  addImageButton: {
    width: 90,
    height: 90,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  addImageText: {
    ...Typography.small,
    color: Colors.primary,
    marginTop: Spacing.xs,
  },
  imageWrapper: {
    position: "relative",
  },
  previewImage: {
    width: 90,
    height: 90,
    borderRadius: BorderRadius.md,
  },
  removeImageButton: {
    position: "absolute",
    top: -8,
    right: -8,
    backgroundColor: Colors.white,
    borderRadius: 11,
  },
  uploadButton: {
    marginTop: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  uploadButtonContent: {
    paddingVertical: Spacing.xs,
  },
  actionButton: {
    borderRadius: BorderRadius.md,
    marginTop: Spacing.sm,
    ...Shadows.sm,
  },
  actionButtonContent: {
    paddingVertical: Spacing.sm,
  },
  actionButtonLabel: {
    ...Typography.bodySemibold,
    color: Colors.white,
  },
  deliveredBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.successLight,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    marginTop: Spacing.sm,
  },
  deliveredText: {
    ...Typography.bodySemibold,
    color: Colors.accent,
    marginLeft: Spacing.sm,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  overlayBox: {
    backgroundColor: Colors.white,
    padding: Spacing.xxl,
    borderRadius: BorderRadius.lg,
    alignItems: "center",
    ...Shadows.lg,
  },
  overlayText: {
    marginTop: Spacing.md,
    ...Typography.captionMedium,
    color: Colors.textPrimary,
  },
});

export default LoadDetailScreen;








