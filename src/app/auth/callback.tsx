import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useAuth } from "../../features/auth/AuthProvider";
import { COLORS, RADIUS } from "../../theme";

export default function AuthCallbackScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    error?: string | string[];
    error_description?: string | string[];
  }>();
  const { session, loading } = useAuth();
  const callbackErrorRaw = params.error_description ?? params.error;
  const callbackError = Array.isArray(callbackErrorRaw)
    ? callbackErrorRaw[0]
    : callbackErrorRaw;

  useEffect(() => {
    if (loading || callbackError) return;

    const timer = setTimeout(() => {
      router.replace(session ? "/account" : "/login");
    }, 650);

    return () => clearTimeout(timer);
  }, [callbackError, loading, router, session]);

  if (callbackError) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorTitle}>Konfirmasi Tidak Berhasil</Text>
        <Text style={styles.text}>{callbackError}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.replace("/login")}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Kembali ke Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator color={COLORS.primary} size="large" />
      <Text style={styles.title}>Menyelesaikan Konfirmasi</Text>
      <Text style={styles.text}>
        {loading
          ? "Mohon tunggu sebentar..."
          : session
            ? "Konfirmasi berhasil. Membuka akun..."
            : "Konfirmasi selesai. Mengarahkan ke halaman login..."}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    backgroundColor: "#FFFFFF",
  },
  title: {
    marginTop: 16,
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  errorTitle: {
    color: COLORS.danger,
    fontSize: 18,
    fontWeight: "800",
    textAlign: "center",
  },
  text: {
    marginTop: 8,
    color: COLORS.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
  },
  button: {
    minHeight: 46,
    justifyContent: "center",
    marginTop: 22,
    paddingHorizontal: 22,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  buttonText: { color: "#FFFFFF", fontSize: 13, fontWeight: "700" },
});
