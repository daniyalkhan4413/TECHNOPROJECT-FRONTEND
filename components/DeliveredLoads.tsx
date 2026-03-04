import React, { useEffect, useState } from "react";
import {
  FlatList,
  StyleSheet,
  View,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import {
  Card,
  Text,
  Divider,
  ActivityIndicator,
  Button,
} from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "../theme/colors";
import { isNetworkError } from "../service/networkUtils";

type Shipment = {
  id: number;
  pickup_city: string;
  dropoff_city: string;
  milage: number | null;
  is_tracking_accepted: boolean;
  delivered: boolean;
};

const DeliveredLoadList: React.FC = () => {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const fetchDeliveredShipments = async () => {
    setLoading(true);
    setNetworkError(false);
    try {
      const token = await AsyncStorage.getItem("accessToken");
      if (!token) {
        setShipments([]);
        return;
      }

      const response = await axios.get(
        "https://daniyal4413.pythonanywhere.com/api/driver/delivered-loads/",
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      setShipments(response.data);
    } catch (error) {
      if (isNetworkError(error)) {
        setNetworkError(true);
        setShipments([]);
      } else {
        setNetworkError(false);
        setShipments([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDeliveredShipments();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDeliveredShipments();
  };

  const renderItem = ({ item }: { item: Shipment }) => (
    <TouchableOpacity activeOpacity={0.7} style={styles.touchWrapper}>
      <Card style={styles.card}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.iconWrapper}>
              <MaterialCommunityIcons
                name="package-variant-closed-check"
                size={22}
                color={Colors.accent}
              />
            </View>
            <View>
              <Text style={styles.cardTitle}>Load #{item.id}</Text>
              <Text style={styles.cardSubtitle}>
                {item.milage ? `${item.milage} mi` : "Distance N/A"}
              </Text>
            </View>
          </View>
          <View style={styles.statusBadge}>
            <MaterialCommunityIcons
              name="check-circle"
              size={14}
              color={Colors.accent}
            />
            <Text style={styles.statusText}>Delivered</Text>
          </View>
        </View>

        <Divider style={styles.divider} />

        {/* Route */}
        <View style={styles.routeContainer}>
          <View style={styles.routePoint}>
            <View style={styles.routeIconWrapper}>
              <MaterialCommunityIcons
                name="circle-outline"
                size={14}
                color={Colors.textMuted}
              />
            </View>
            <View style={styles.routeInfo}>
              <Text style={styles.routeLabel}>Pickup</Text>
              <Text style={styles.routeCity} numberOfLines={1}>
                {item.pickup_city}
              </Text>
            </View>
          </View>

          <View style={styles.routeLine}>
            <View style={styles.dashedLine} />
            <MaterialCommunityIcons
              name="chevron-down"
              size={16}
              color={Colors.border}
            />
          </View>

          <View style={styles.routePoint}>
            <View style={styles.routeIconWrapper}>
              <MaterialCommunityIcons
                name="map-marker-check"
                size={16}
                color={Colors.accent}
              />
            </View>
            <View style={styles.routeInfo}>
              <Text style={styles.routeLabel}>Drop-off</Text>
              <Text style={styles.routeCity} numberOfLines={1}>
                {item.dropoff_city}
              </Text>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <View style={styles.footerItem}>
            <MaterialCommunityIcons
              name="map-marker-distance"
              size={16}
              color={Colors.textMuted}
            />
            <Text style={styles.footerText}>{item.milage ?? "N/A"} miles</Text>
          </View>
          <View style={styles.footerItem}>
            <MaterialCommunityIcons
              name="check-decagram"
              size={16}
              color={Colors.accent}
            />
            <Text style={styles.footerText}>Completed</Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Delivered Loads...</Text>
      </View>
    );
  }

  if (networkError) {
    return (
      <SafeAreaView edges={["top"]} style={styles.container}>
        <View style={styles.offlineContainer}>
          <View style={styles.offlineIconWrapper}>
            <MaterialCommunityIcons
              name="wifi-off"
              size={56}
              color={Colors.textMuted}
            />
          </View>
          <Text style={styles.offlineTitle}>No internet connection</Text>
          <Text style={styles.offlineText}>
            Check your connection and try again to load your delivered shipments.
          </Text>
          <Button
            mode="contained"
            onPress={() => fetchDeliveredShipments()}
            style={styles.retryButton}
            contentStyle={styles.retryButtonContent}
            labelStyle={styles.retryButtonLabel}
            icon="refresh"
            buttonColor={Colors.primary}
          >
            Try again
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={["top"]} style={styles.container}>
      {/* Header */}
      <View style={styles.screenHeader}>
        <Text style={styles.heading}>Delivered</Text>
        <Text style={styles.subheading}>
          {shipments.length} completed shipment{shipments.length !== 1 ? "s" : ""}
        </Text>
      </View>

      <FlatList
        data={shipments}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconWrapper}>
              <MaterialCommunityIcons
                name="package-variant-closed"
                size={48}
                color={Colors.textMuted}
              />
            </View>
            <Text style={styles.emptyTitle}>No Deliveries Yet</Text>
            <Text style={styles.emptyText}>
              Your completed shipments will appear here
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  screenHeader: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.background,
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
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 100,
    flexGrow: 1,
  },
  touchWrapper: {
    borderRadius: BorderRadius.lg,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    ...Shadows.md,
    overflow: "hidden",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.successLight,
    justifyContent: "center",
    alignItems: "center",
    marginRight: Spacing.md,
  },
  cardTitle: {
    ...Typography.bodySemibold,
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
  statusText: {
    ...Typography.smallMedium,
    color: Colors.accent,
    marginLeft: Spacing.xs,
  },
  divider: {
    backgroundColor: Colors.borderLight,
  },
  routeContainer: {
    padding: Spacing.lg,
  },
  routePoint: {
    flexDirection: "row",
    alignItems: "center",
  },
  routeIconWrapper: {
    width: 28,
    alignItems: "center",
  },
  routeInfo: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  routeLabel: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  routeCity: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginTop: 2,
  },
  routeLine: {
    marginLeft: 6,
    paddingVertical: Spacing.xs,
    alignItems: "center",
  },
  dashedLine: {
    width: 1,
    height: 16,
    backgroundColor: Colors.border,
  },
  footer: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    marginTop: Spacing.xs,
  },
  footerItem: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: Spacing.xl,
  },
  footerText: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginLeft: Spacing.xs,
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
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xxxl,
    paddingTop: 100,
  },
  emptyIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.borderLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.lg,
  },
  emptyTitle: {
    ...Typography.h4,
    color: Colors.textPrimary,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  offlineContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xxxl,
  },
  offlineIconWrapper: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.borderLight,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  offlineTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    textAlign: "center",
  },
  offlineText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: Spacing.xxl,
  },
  retryButton: {
    borderRadius: BorderRadius.md,
    ...Shadows.sm,
  },
  retryButtonContent: {
    paddingVertical: Spacing.sm,
  },
  retryButtonLabel: {
    ...Typography.bodySemibold,
    color: Colors.white,
  },
});

export default DeliveredLoadList;






