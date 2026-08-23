import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AuthProvider,
  useAuth,
} from "../features/auth/AuthProvider";
import { COLORS } from "../theme";

// Pertahankan native splash Expo sampai font/aset awal siap.
void SplashScreen.preventAutoHideAsync().catch(() => {
  // Aman diabaikan jika splash sudah dikelola oleh runtime.
});

const queryClient = new QueryClient();
const CUSTOM_SPLASH_DURATION_MS = 3500;

export const unstable_settings = {
  initialRouteName: "index",
};

function AppNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="auth/callback" />

      <Stack.Protected guard={!session}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      <Stack.Protected guard={Boolean(session)}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="device-detail" />
        <Stack.Screen name="edit-device" />
        <Stack.Screen name="income-detail" />
        <Stack.Screen name="payment-detail" />
        <Stack.Screen name="account" />

        <Stack.Screen
          name="action-sheet-modal"
          options={{
            presentation: "transparentModal",
            animation: "fade",
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}

function CustomLaunchSplash() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.customSplashContainer}>
      <StatusBar style="light" />

      <Image
        source={require("../../assets/splash-screen.png")}
        resizeMode="cover"
        style={styles.customSplashImage}
      />

      {/*
        Bar putih di bagian bawah splash.
        Tingginya mengikuti safe-area Android/iOS dan minimal 28 px.
      */}
      <View
        style={[
          styles.customSplashBottomBar,
          { height: Math.max(insets.bottom, 28) },
        ]}
      />
    </View>
  );
}

export default function RootLayout() {
  const [showCustomSplash, setShowCustomSplash] = useState(true);

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular: require(
      "../../assets/fonts/Inter-Regular.ttf"
    ),
    Inter_500Medium: require(
      "../../assets/fonts/Inter-Medium.ttf"
    ),
    Inter_600SemiBold: require(
      "../../assets/fonts/Inter-SemiBold.ttf"
    ),
    Inter_700Bold: require(
      "../../assets/fonts/Inter-Bold.ttf"
    ),
  });

  const appAssetsReady = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (!appAssetsReady) {
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;

    const startCustomSplash = async () => {
      // Native/Expo splash selesai lebih dulu.
      try {
        await SplashScreen.hideAsync();
      } catch {
        // Tidak perlu memblokir app jika native splash sudah tersembunyi.
      }

      if (cancelled) {
        return;
      }

      // Setelah native splash hilang, tampilkan splash custom selama 3.5 detik.
      timer = setTimeout(() => {
        if (!cancelled) {
          setShowCustomSplash(false);
        }
      }, CUSTOM_SPLASH_DURATION_MS);
    };

    void startCustomSplash();

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [appAssetsReady]);

  // Native splash tetap tampil selama font belum siap.
  if (!appAssetsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <BottomSheetModalProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StatusBar style={showCustomSplash ? "light" : "dark"} />
            <AppNavigator />
            {showCustomSplash ? <CustomLaunchSplash /> : null}
          </AuthProvider>
        </QueryClientProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },

  customSplashContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    backgroundColor: "#FFFFFF",
  },

  customSplashImage: {
    flex: 1,
    width: "100%",
    height: "100%",
  },

  customSplashBottomBar: {
    width: "100%",
    backgroundColor: "#FFFFFF",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
});
