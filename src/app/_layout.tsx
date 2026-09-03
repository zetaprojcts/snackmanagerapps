import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import {
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import Constants from "expo-constants";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  AuthProvider,
  useAuth,
} from "../features/auth/AuthProvider";
import { COLORS, RADIUS, SHADOW } from "../theme";

void SplashScreen.preventAutoHideAsync().catch(() => {
  // Aman diabaikan jika native splash sudah dikelola oleh runtime.
});

const queryClient = new QueryClient();

const CUSTOM_SPLASH_DURATION_MS = 3500;
const SPLASH_BACKGROUND = "#0141F8";

export const unstable_settings = {
  initialRouteName: "index",
};

type AppDialogButton = {
  text?: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
};

type AppDialogState = {
  title: string;
  message?: string;
  buttons: AppDialogButton[];
  cancelable: boolean;
  onDismiss?: () => void;
};

function AppAlertHost() {
  const [dialog, setDialog] = useState<AppDialogState | null>(null);

  useEffect(() => {
    const previousAlert = Alert.alert;

    Alert.alert = (title, message, buttons, options) => {
      setDialog({
        title,
        message,
        buttons:
          buttons && buttons.length > 0
            ? buttons.map((button) => ({
                text: button.text,
                onPress: button.onPress as (() => void) | undefined,
                style: button.style,
              }))
            : [{ text: "OK" }],
        cancelable: options?.cancelable !== false,
        onDismiss: options?.onDismiss,
      });
    };

    return () => {
      Alert.alert = previousAlert;
    };
  }, []);

  const dismiss = (button?: AppDialogButton) => {
    setDialog(null);
    button?.onPress?.();
  };

  const dismissByBackdrop = () => {
    if (!dialog?.cancelable) {
      return;
    }

    const cancelButton = dialog.buttons.find(
      (button) => button.style === "cancel",
    );

    setDialog(null);
    cancelButton?.onPress?.();
    dialog.onDismiss?.();
  };

  if (!dialog) {
    return null;
  }

  return (
    <Modal
      animationType="fade"
      onRequestClose={dismissByBackdrop}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      transparent
      visible
    >
      <View style={styles.alertOverlay}>
        {dialog.cancelable ? (
          <Pressable
            accessibilityLabel="Tutup dialog"
            onPress={dismissByBackdrop}
            style={StyleSheet.absoluteFill}
          />
        ) : null}

        <View style={styles.alertCard}>
          <Text style={styles.alertTitle}>{dialog.title}</Text>

          {dialog.message ? (
            <Text style={styles.alertMessage}>{dialog.message}</Text>
          ) : null}

          <View style={styles.alertActions}>
            {dialog.buttons.map((button, index) => {
              const isCancel = button.style === "cancel";

              return (
                <TouchableOpacity
                  accessibilityRole="button"
                  key={`${button.text ?? "OK"}-${index}`}
                  onPress={() => dismiss(button)}
                  style={[
                    styles.alertButton,
                    isCancel
                      ? styles.alertButtonSecondary
                      : styles.alertButtonPrimary,
                  ]}
                >
                  <Text
                    style={[
                      styles.alertButtonText,
                      isCancel
                        ? styles.alertButtonSecondaryText
                        : styles.alertButtonPrimaryText,
                    ]}
                  >
                    {button.text ?? "OK"}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

function AppNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator
          size="large"
          color="#FFFFFF"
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
        <Stack.Screen name="wallet-settings" />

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

type CustomLaunchSplashProps = {
  running: boolean;
};

function CustomLaunchSplash({
  running,
}: CustomLaunchSplashProps) {
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!running) {
      progress.setValue(0);
      return;
    }

    progress.setValue(0);

    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: CUSTOM_SPLASH_DURATION_MS,
      useNativeDriver: false,
    });

    animation.start();

    return () => {
      animation.stop();
    };
  }, [progress, running]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.customSplashContainer}>
      <Image
        source={require("../../assets/splash-screen.png")}
        resizeMode="cover"
        style={styles.customSplashImage}
      />

      <View
        pointerEvents="none"
        style={[
          styles.progressArea,
          {
            bottom: Math.max(insets.bottom + 12, 20),
          },
        ]}
      >
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                width: progressWidth,
              },
            ]}
          />
        </View>

        <Text style={styles.versionText}>
          v{Constants.expoConfig?.version ?? "2.2.0"}
        </Text>
      </View>
    </View>
  );
}

export default function RootLayout() {
  const [showCustomSplash, setShowCustomSplash] = useState(true);
  const [customSplashRunning, setCustomSplashRunning] =
    useState(false);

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
      try {
        await SplashScreen.hideAsync();
      } catch {
        // Tidak perlu memblokir app jika native splash sudah tersembunyi.
      }

      if (cancelled) {
        return;
      }

      // Progress baru dimulai setelah native splash benar-benar dilepas,
      // sehingga 3,5 detik dihitung dari custom splash yang terlihat.
      setCustomSplashRunning(true);

      timer = setTimeout(() => {
        if (!cancelled) {
          setShowCustomSplash(false);
          setCustomSplashRunning(false);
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

  // Native splash tetap menutup layar selama font awal belum siap.
  if (!appAssetsReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <BottomSheetModalProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StatusBar
              style={showCustomSplash ? "light" : "dark"}
              translucent={showCustomSplash}
              backgroundColor={
                showCustomSplash
                  ? "transparent"
                  : undefined
              }
            />

            <AppNavigator />
            <AppAlertHost />

            {showCustomSplash ? (
              <CustomLaunchSplash
                running={customSplashRunning}
              />
            ) : null}
          </AuthProvider>
        </QueryClientProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SPLASH_BACKGROUND,
  },

  customSplashContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    overflow: "hidden",
    backgroundColor: SPLASH_BACKGROUND,
  },

  customSplashImage: {
    flex: 1,
    width: "100%",
    height: "100%",
  },

  progressArea: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },

  progressTrack: {
    width: "62%",
    height: 4,
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.28)",
  },

  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
  },

  versionText: {
    marginTop: 8,
    color: "rgba(255,255,255,0.82)",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.4,
  },

  alertOverlay: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 28,
    backgroundColor: "rgba(15,23,42,0.52)",
  },

  alertCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    padding: 22,
    borderRadius: RADIUS.card,
    backgroundColor: COLORS.card,
    ...SHADOW.card,
  },

  alertTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },

  alertMessage: {
    marginTop: 10,
    color: COLORS.textMuted,
    fontSize: 15,
    lineHeight: 22,
    fontFamily: "Inter_400Regular",
  },

  alertActions: {
    marginTop: 22,
    flexDirection: "row",
    justifyContent: "flex-end",
    flexWrap: "wrap",
    gap: 10,
  },

  alertButton: {
    minWidth: 82,
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: RADIUS.control,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },

  alertButtonPrimary: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary,
  },

  alertButtonSecondary: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.card,
  },

  alertButtonText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },

  alertButtonPrimaryText: {
    color: "#FFFFFF",
  },

  alertButtonSecondaryText: {
    color: COLORS.primary,
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: SPLASH_BACKGROUND,
  },
});
