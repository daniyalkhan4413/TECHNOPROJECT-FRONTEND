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
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StackParamList } from "../types/navigationTypes";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "../theme/colors";
import { isNetworkError } from "../service/networkUtils";

type Shipment = {
  id: number;
  pickup_city: string;
  dropoff_city: string;
  milage: number | null;
  is_tracking_accepted: boolean;
  status: string;
  pickup_date?: string | null;
  created_at?: string;
};

type ShipmentListNavigationProp = NativeStackNavigationProp<
  StackParamList,
  "ShipmentList"
>;

const ShipmentList: React.FC = () => {
  const navigation = useNavigation<ShipmentListNavigationProp>();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const fetchShipments = async () => {
    setLoading(true);
    setNetworkError(false);
    try {
      const token = await AsyncStorage.getItem("accessToken");
      if (!token) return;

      const response = await axios.get(
        "https://daniyal4413.pythonanywhere.com/api/driver/loads/",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const activeLoads = response.data.filter(
        (load: Shipment) => load.status !== "delivered"
      );

      setShipments(activeLoads);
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
    fetchShipments();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchShipments();
  };

  const handleNavigateToLoadDetail = (loadId: number) => {
    navigation.navigate("LoadDetail", { loadId });
  };

  const groupShipments = (shipments: Shipment[]) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const startOfDay = (d: Date) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate());

    const groups: Record<string, Shipment[]> = {
      Today: [],
      Tomorrow: [],
      "This Week": [],
      Upcoming: [],
      Earlier: [],
    };

    shipments.forEach((shipment) => {
      const dateStr = shipment.pickup_date || shipment.created_at;
      if (!dateStr) return;

      const date = new Date(dateStr);

      const diffDays = Math.floor(
        (startOfDay(today).getTime() - startOfDay(date).getTime()) /
          (1000 * 60 * 60 * 24)
      );

      if (date.toDateString() === today.toDateString()) {
        groups.Today.push(shipment);
      } else if (date.toDateString() === tomorrow.toDateString()) {
        groups.Tomorrow.push(shipment);
      } else if (diffDays > 0 && diffDays <= 7) {
        groups["This Week"].push(shipment);
      } else if (date > tomorrow) {
        groups.Upcoming.push(shipment);
      } else {
        groups.Earlier.push(shipment);
      }
    });

    return groups;
  };

  const groupedShipments = groupShipments(shipments);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "assigned":
        return Colors.info;
      case "tracking_started":
        return Colors.warning;
      case "arrived_at_pickup":
        return Colors.primary;
      case "in_transit":
        return Colors.accent;
      default:
        return Colors.textSecondary;
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      assigned: "Assigned",
      tracking_started: "Tracking",
      arrived_at_pickup: "At Pickup",
      arrived_at_delivery: "At Delivery",
      in_transit: "In Transit",
      delivered: "Delivered",
    };
  
    return labels[status] || status.replace(/_/g, " ");
  };

  const renderItem = ({ item }: { item: Shipment }) => (
    <TouchableOpacity
      onPress={() => handleNavigateToLoadDetail(item.id)}
      activeOpacity={0.7}
      style={styles.touchableWrapper}
    >
      <Card style={styles.card}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.iconWrapper}>
              <MaterialCommunityIcons
                name="truck-fast-outline"
                size={22}
                color={Colors.primary}
              />
            </View>
            <View>
              <Text style={styles.cardTitle}>Load #{item.id}</Text>
              <Text style={styles.cardSubtitle}>
                {item.milage ? `${item.milage} KM` : "Distance N/A"}
              </Text>
            </View>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: `${getStatusColor(item.status)}15` },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: getStatusColor(item.status) },
              ]}
            />
            <Text
              style={[styles.statusText, { color: getStatusColor(item.status) }]}
            >
              {getStatusLabel(item.status)}
            </Text>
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
                color={Colors.primary}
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
                name="map-marker"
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
            <Text style={styles.footerText}>
              {item.milage ?? "N/A"} KM
            </Text>
          </View>
          <View style={styles.footerItem}>
            <MaterialCommunityIcons
              name={item.is_tracking_accepted ? "check-circle" : "clock-outline"}
              size={16}
              color={item.is_tracking_accepted ? Colors.accent : Colors.warning}
            />
            <Text style={styles.footerText}>
              {item.is_tracking_accepted ? "Tracking On" : "Pending"}
            </Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading Active Loads...</Text>
      </View>
    );
  }

  if (networkError) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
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
            Check your connection and try again to load your shipments.
          </Text>
          <Button
            mode="contained"
            onPress={() => fetchShipments()}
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

  const hasAnyLoads = Object.values(groupedShipments).some((g) => g.length > 0);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.screenHeader}>
        <Text style={styles.heading}>Active Loads</Text>
        <Text style={styles.subheading}>
          {shipments.length} shipment{shipments.length !== 1 ? "s" : ""}
        </Text>
      </View>

      {!hasAnyLoads ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrapper}>
            <MaterialCommunityIcons
              name="truck-outline"
              size={48}
              color={Colors.textMuted}
            />
          </View>
          <Text style={styles.emptyTitle}>No Active Loads</Text>
          <Text style={styles.emptyText}>
            Pull down to refresh and check for new shipments
          </Text>
        </View>
      ) : (
        <FlatList
          data={Object.entries(groupedShipments).filter(
            ([, list]) => list.length > 0
          )}
          keyExtractor={([key]) => key}
          renderItem={({ item: [groupName, groupList] }) => (
            <View style={styles.groupContainer}>
              <Text style={styles.groupHeader}>{groupName}</Text>
              <FlatList
                data={groupList}
                keyExtractor={(s) => s.id.toString()}
                renderItem={renderItem}
                ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
                scrollEnabled={false}
              />
            </View>
          )}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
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
  groupContainer: {
    marginBottom: Spacing.xl,
  },
  groupHeader: {
    ...Typography.smallMedium,
    color: Colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 100,
  },
  touchableWrapper: {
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
    backgroundColor: Colors.primarySoft,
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
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: Spacing.xs,
  },
  statusText: {
    ...Typography.smallMedium,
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

export default ShipmentList;






