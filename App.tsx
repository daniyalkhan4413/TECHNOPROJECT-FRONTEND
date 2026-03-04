import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "./components/LoginScreen";
import HomeScreen from "./components/HomeScreen";
import LocationTracker from "./components/LocationTracker";
import LoadDetail from "./components/LoadDetailScreen";
import MarketLoadBidScreen from "./components/MarketLoadBidScreen";
import "./locationService";
import { SafeAreaProvider } from "react-native-safe-area-context";

const Stack = createNativeStackNavigator();

export default function App() {
  const [showBootScreen, setShowBootScreen] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowBootScreen(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  if (showBootScreen) {
    return (
      <SafeAreaProvider>
        <View style={styles.bootContainer}>
          <Text style={styles.bootText}>ROUTIO</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="HomeScreen"
            component={HomeScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="LocationTracker"
            component={LocationTracker}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="LoadDetail"
            component={LoadDetail}
            options={{ headerShown: true }}
          />
          <Stack.Screen
            name="MarketLoadBid"
            component={MarketLoadBidScreen}
            options={{ title: "Place Bid", headerShown: true }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bootContainer: {
    flex: 1,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  bootText: {
    fontSize: 40,
    fontWeight: "800",
    letterSpacing: 4,
    color: "#0f172a",
  },
});
