import React, { useEffect, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import {
  ActivityIndicator,
  Button,
  Card,
  Divider,
  Text,
} from "react-native-paper";
import {
  fetchMarketLoads,
  MarketLoad,
} from "../service/marketplaceService";
import {
  BorderRadius,
  Colors,
  Shadows,
  Spacing,
  Typography,
} from "../theme/colors";
import { StackParamList } from "../types/navigationTypes";
import { isNetworkError } from "../service/networkUtils";

type NavigationProp = NativeStackNavigationProp<StackParamList, "HomeScreen">;

const MarketplaceLoads: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [loads, setLoads] = useState<MarketLoad[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [networkError, setNetworkError] = useState(false);

  const loadMarketplace = async () => {
    setNetworkError(false);
    if (!refreshing) setLoading(true);

    try {
      const data = await fetchMarketLoads();
      setLoads(data);
    } catch (error) {
      if (isNetworkError(error)) setNetworkError(true);
      setLoads([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMarketplace();
  }, []);

  const renderItem = ({ item }: { item: MarketLoad }) => (
    <TouchableOpacity
      activeOpacity={0.75}
      style={styles.touchWrap}
      onPress={() => navigation.navigate("MarketLoadBid", { load: item })}
    >
      <Card style={styles.card}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.cardTitle}>
              {item.load_number || `Load #${item.id}`}
            </Text>
            <Text style={styles.cardSubtitle}>
              {item.milage ?? "N/A"} KM
            </Text>
          </View>

          <View
            style={[
              styles.badge,
              {
                backgroundColor: item.has_bid
                  ? Colors.warningLight
                  : Colors.infoLight,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                { color: item.has_bid ? Colors.warning : Colors.info },
              ]}
            >
              {item.has_bid ? "Bid Sent" : "Open"}
            </Text>
          </View>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.routeRow}>
          <MaterialCommunityIcons
            name="map-marker-radius-outline"
            size={18}
            color={Colors.textSecondary}
          />
          <Text style={styles.routeText}>
            {item.pickup_city} to {item.dropoff_city}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Base</Text>
          <Text style={styles.priceValue}>
            {item.base_price_pkr ? `PKR ${item.base_price_pkr}` : "Not set"}
          </Text>
        </View>

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Instant</Text>
          <Text style={styles.priceValue}>
            {item.instant_price_pkr ? `PKR ${item.instant_price_pkr}` : "Not set"}
          </Text>
        </View>
      </Card>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.helper}>Loading marketplace...</Text>
      </View>
    );
  }

  if (networkError) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.stateContainer}>
          <MaterialCommunityIcons
            name="wifi-off"
            size={48}
            color={Colors.textMuted}
          />
          <Text style={styles.stateTitle}>Offline</Text>
          <Text style={styles.helper}>Reconnect and try again.</Text>
          <Button
            mode="contained"
            buttonColor={Colors.primary}
            onPress={loadMarketplace}
          >
            Retry
          </Button>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.screenHeader}>
        <Text style={styles.heading}>Marketplace</Text>
        <Text style={styles.helper}>Browse published shipper loads</Text>
      </View>

      <FlatList
        data={loads}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadMarketplace();
            }}
            colors={[Colors.primary]}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.stateContainer}>
            <MaterialCommunityIcons
              name="truck-remove-outline"
              size={56}
              color={Colors.textMuted}
            />
            <Text style={styles.stateTitle}>No published loads</Text>
            <Text style={styles.helper}>
              Pull down to refresh when new shipper loads are posted.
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
  },
  heading: {
    ...Typography.h2,
    color: Colors.textPrimary,
  },
  helper: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: 100,
    flexGrow: 1,
  },
  touchWrap: {
    borderRadius: BorderRadius.lg,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    ...Shadows.sm,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    ...Typography.bodySemibold,
    color: Colors.textPrimary,
  },
  cardSubtitle: {
    ...Typography.small,
    color: Colors.textSecondary,
  },
  badge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  badgeText: {
    ...Typography.smallMedium,
  },
  divider: {
    backgroundColor: Colors.borderLight,
    marginVertical: Spacing.md,
  },
  routeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  routeText: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
    flex: 1,
  },
  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: Spacing.sm,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  priceLabel: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  priceValue: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
  },
  loader: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: Colors.background,
  },
  stateContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.xxxl,
  },
  stateTitle: {
    ...Typography.h4,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
  },
});

export default MarketplaceLoads;
