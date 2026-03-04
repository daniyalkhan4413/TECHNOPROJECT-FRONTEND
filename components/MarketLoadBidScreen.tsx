import React, { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { RouteProp, useRoute } from "@react-navigation/native";
import {
  Button,
  Card,
  Divider,
  HelperText,
  Text,
  TextInput,
} from "react-native-paper";
import {
  instantBookLoad,
  submitBid,
} from "../service/marketplaceService";
import {
  BorderRadius,
  Colors,
  Shadows,
  Spacing,
  Typography,
} from "../theme/colors";
import { StackParamList } from "../types/navigationTypes";

type ScreenRoute = RouteProp<StackParamList, "MarketLoadBid">;

const MarketLoadBidScreen: React.FC = () => {
  const route = useRoute<ScreenRoute>();
  const { load } = route.params;
  const [bidAmount, setBidAmount] = useState(
    load.my_bid_amount_pkr ? String(load.my_bid_amount_pkr) : ""
  );
  const [message, setMessage] = useState("");
  const [loadingBid, setLoadingBid] = useState(false);
  const [bookingInstant, setBookingInstant] = useState(false);
  const [bidStatus, setBidStatus] = useState<string | null>(
    load.my_bid_status || null
  );

  const numericBid = useMemo(() => Number(bidAmount), [bidAmount]);
  const invalidBid = !Number.isFinite(numericBid) || numericBid <= 0;

  const handleSubmitBid = async () => {
    if (invalidBid) {
      Alert.alert("Invalid Amount", "Enter a valid bid amount greater than 0.");
      return;
    }

    setLoadingBid(true);
    try {
      const result = await submitBid(load.id, numericBid, message);
      const status = result?.status ?? result?.bid?.status ?? "pending";
      const amount = result?.amount_pkr ?? result?.bid?.amount_pkr ?? numericBid;
      setBidAmount(String(amount));
      setBidStatus(status);
      Alert.alert("Bid Submitted", "Your bid was sent to the shipper.");
    } catch (error: any) {
      const detail =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Failed to submit bid. Verify backend bid endpoints are enabled.";
      Alert.alert("Bid Failed", detail);
    } finally {
      setLoadingBid(false);
    }
  };

  const handleInstantBook = async () => {
    setBookingInstant(true);
    try {
      await instantBookLoad(load.id);
      setBidStatus("accepted");
      Alert.alert("Load Booked", "You have successfully booked this load.");
    } catch (error: any) {
      const detail =
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Failed to instant book this load.";
      Alert.alert("Instant Book Failed", detail);
    } finally {
      setBookingInstant(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.loadTitle}>{load.load_number || `Load #${load.id}`}</Text>
        <Text style={styles.routeText}>
          {load.pickup_city} to {load.dropoff_city}
        </Text>
        <Divider style={styles.divider} />

        <View style={styles.row}>
          <Text style={styles.key}>Mileage</Text>
          <Text style={styles.value}>{load.milage ?? "N/A"} KM</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.key}>Base Price</Text>
          <Text style={styles.value}>
            {load.base_price_pkr ? `PKR ${load.base_price_pkr}` : "Not set"}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.key}>Instant Price</Text>
          <Text style={styles.value}>
            {load.instant_price_pkr ? `PKR ${load.instant_price_pkr}` : "Not set"}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.key}>Your Bid Status</Text>
          <Text style={styles.value}>{bidStatus || "No bid submitted"}</Text>
        </View>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Place Your Bid</Text>
        <Divider style={styles.divider} />

        <TextInput
          mode="outlined"
          label="Bid Amount (PKR)"
          value={bidAmount}
          onChangeText={setBidAmount}
          keyboardType="numeric"
          outlineColor={Colors.border}
          activeOutlineColor={Colors.primary}
          style={styles.input}
        />
        <HelperText type="error" visible={bidAmount.length > 0 && invalidBid}>
          Enter a valid positive number.
        </HelperText>

        <TextInput
          mode="outlined"
          label="Message (optional)"
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={4}
          outlineColor={Colors.border}
          activeOutlineColor={Colors.primary}
          style={styles.input}
        />

        <Button
          mode="contained"
          onPress={handleSubmitBid}
          buttonColor={Colors.primary}
          loading={loadingBid}
          disabled={loadingBid || invalidBid}
          style={styles.submit}
        >
          {bidStatus ? "Update Bid" : "Submit Bid"}
        </Button>

        {load.instant_price_pkr ? (
          <Button
            mode="outlined"
            onPress={handleInstantBook}
            loading={bookingInstant}
            disabled={bookingInstant || loadingBid}
            textColor={Colors.primary}
            style={styles.instantBook}
          >
            Instant Book for PKR {load.instant_price_pkr}
          </Button>
        ) : null}
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    padding: Spacing.lg,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    ...Shadows.sm,
  },
  loadTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
  },
  routeText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  sectionTitle: {
    ...Typography.bodySemibold,
    color: Colors.textPrimary,
  },
  divider: {
    backgroundColor: Colors.borderLight,
    marginVertical: Spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  key: {
    ...Typography.small,
    color: Colors.textMuted,
  },
  value: {
    ...Typography.bodyMedium,
    color: Colors.textPrimary,
  },
  input: {
    backgroundColor: Colors.white,
  },
  submit: {
    marginTop: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  instantBook: {
    marginTop: Spacing.sm,
    borderRadius: BorderRadius.md,
    borderColor: Colors.primary,
  },
});

export default MarketLoadBidScreen;
