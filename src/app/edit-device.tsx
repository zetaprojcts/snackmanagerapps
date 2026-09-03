import React, { useEffect, useState } from "react";

import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useLocalSearchParams, useRouter } from "expo-router";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { ChevronLeft, Save } from "lucide-react-native";

import { Dropdown } from "react-native-element-dropdown";

import EmptyState from "../components/ui/EmptyState";
import { DeviceCardSkeleton } from "../components/ui/Skeleton";

import { useAuth } from "../features/auth/AuthProvider";
import { BRANDS, getDeviceById, updateDevice } from "../features/devices/api";
import { getEwalletSettings } from "../features/ewallets/api";

import { COLORS, RADIUS, SHADOW } from "../theme";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BRAND_OPTIONS = BRANDS.map((brand) => ({
  label: brand.toUpperCase(),
  value: brand,
}));

const LOGIN_VIA_OPTIONS = [
  { label: "EMAIL", value: "email" },
  { label: "NOMOR TELEPON", value: "phone" },
];

export default function EditDevice() {
  const { id } = useLocalSearchParams();

  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/(tabs)/devices");
  };

  const queryClient = useQueryClient();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const {
    data: walletSettings,
    isLoading: walletsLoading,
    isError: walletsError,
  } = useQuery({
    queryKey: ["tenant", user?.id, "ewallet-settings"],
    queryFn: getEwalletSettings,
    enabled: Boolean(user),
  });

  const [form, setForm] = useState({
    brand: "Samsung",
    device_name: "",
    phone_number: "",
    email: "",
    ewallet: "-",
    login_via: "",
    is_active: true,
  });

  const {
    data: currentDevice,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["tenant", user?.id, "device", id],
    queryFn: () => getDeviceById(id as string),
    enabled: Boolean(user && id),
  });

  const currentWalletName = currentDevice?.ewallet?.trim() || "";
  const visibleWallets = (walletSettings ?? []).filter(
    (wallet) =>
      wallet.is_active ||
      wallet.name.toLocaleLowerCase("id-ID") ===
        currentWalletName.toLocaleLowerCase("id-ID"),
  );
  const ewalletOptions = [
    { label: "-", value: "-" },
    ...visibleWallets.map((wallet) => ({
      label: `${wallet.name.toUpperCase()}${wallet.is_active ? "" : " (NONAKTIF)"}`,
      value: wallet.name,
    })),
  ];

  useEffect(() => {
    if (!currentDevice) {
      return;
    }

    setForm({
      brand: currentDevice.brand || "Samsung",

      device_name: currentDevice.device_name || "",

      phone_number: currentDevice.phone_number || "",

      email: currentDevice.email || "",

      ewallet: currentDevice.ewallet || "-",

      login_via: currentDevice.login_via || "",

      is_active: currentDevice.is_active ?? true,
    });
  }, [currentDevice]);

  const mutation = useMutation({
    mutationFn: (data: any) => updateDevice(id as string, data),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "devices"],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "device", id],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "device-detail", id],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "income"],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "payment"],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "balance"],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "income-detail"],
      });

      queryClient.invalidateQueries({
        queryKey: ["tenant", user?.id, "payment-detail"],
      });

      Alert.alert("Sukses", "Perangkat berhasil diperbarui");

      handleBack();
    },

    onError: (error: any) => {
      Alert.alert("Gagal", error.message);
    },
  });

  const handleSave = () => {
    if (!form.device_name.trim()) {
      Alert.alert("Perhatian", "Nama perangkat wajib diisi");

      return;
    }

    const normalizedEmail = form.email.trim().toLowerCase();
    if (normalizedEmail && !/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      Alert.alert("Email tidak valid", "Periksa kembali alamat email perangkat.");
      return;
    }

    if (form.login_via === "email" && !normalizedEmail) {
      Alert.alert("Perhatian", "Isi email perangkat untuk menggunakan login via Email.");
      return;
    }

    if (form.login_via === "phone" && !form.phone_number.trim()) {
      Alert.alert(
        "Perhatian",
        "Isi nomor telepon perangkat untuk menggunakan login via Nomor Telepon.",
      );
      return;
    }

    mutation.mutate({
      brand: form.brand.trim(),

      device_name: form.device_name.trim(),

      phone_number: form.phone_number.trim(),

      email: normalizedEmail,

      ewallet: form.ewallet === "-" ? null : form.ewallet,

      login_via: form.login_via || null,

      is_active: form.is_active,
    });
  };

  if (isLoading) {
    return (
      <ScrollView style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <View style={styles.content}>
          <DeviceCardSkeleton />
          <DeviceCardSkeleton />
          <DeviceCardSkeleton />
        </View>
      </ScrollView>
    );
  }

  if (isError || !currentDevice) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <EmptyState
          style={styles.errorState}
          title={isError ? "Gagal Memuat Perangkat" : "Perangkat Tidak Ditemukan"}
          subtitle={
            error instanceof Error
              ? error.message
              : "Data perangkat tidak tersedia."
          }
          actionLabel={isError ? "Coba Lagi" : "Kembali"}
          onAction={isError ? () => void refetch() : handleBack}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top + 8 }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <ChevronLeft size={24} color={COLORS.text} />
          </TouchableOpacity>

          <Text style={styles.title}>Edit Perangkat</Text>

          <View
            style={{
              width: 24,
            }}
          />
        </View>

        <View style={styles.statusCard}>
          <View>
            <Text style={styles.statusTitle}>Status Perangkat</Text>

            <Text
              style={[
                styles.statusText,
                {
                  color: form.is_active ? COLORS.success : COLORS.danger,
                },
              ]}
            >
              {form.is_active ? "Aktif" : "Nonaktif"}
            </Text>
          </View>

          <Switch
            value={form.is_active}
            onValueChange={(value) =>
              setForm({
                ...form,
                is_active: value,
              })
            }
          />
        </View>

        <View style={styles.formCard}>
          <Text style={styles.label}>Nama Brand</Text>

          <Dropdown
            style={styles.dropdown}
            containerStyle={styles.dropdownMenu}
            placeholderStyle={styles.dropdownText}
            selectedTextStyle={styles.dropdownText}
            data={BRAND_OPTIONS}
            labelField="label"
            valueField="value"
            value={form.brand}
            mode="modal"
            maxHeight={300}
            inverted={false}
            flatListProps={{
              showsVerticalScrollIndicator: true,
              nestedScrollEnabled: true,
            }}
            onChange={(item) =>
              setForm({
                ...form,
                brand: item.value,
              })
            }
          />

          <Text style={styles.label}>Tipe Perangkat</Text>

          <TextInput
            placeholder="Masukkan nama perangkat"
            style={styles.input}
            value={form.device_name}
            onChangeText={(text) =>
              setForm({
                ...form,
                device_name: text,
              })
            }
          />

          <Text style={styles.label}>Nomor Telepon</Text>

          <TextInput
            style={styles.input}
            keyboardType="phone-pad"
            value={form.phone_number}
            onChangeText={(text) =>
              setForm({
                ...form,
                phone_number: text,
              })
            }
          />

          <Text style={styles.label}>Email</Text>

          <TextInput
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={(text) =>
              setForm({
                ...form,
                email: text,
              })
            }
          />

          <Text style={styles.label}>Login Via</Text>

          <Dropdown
            style={styles.dropdown}
            containerStyle={styles.dropdownMenu}
            placeholderStyle={styles.dropdownText}
            selectedTextStyle={styles.dropdownText}
            data={LOGIN_VIA_OPTIONS}
            labelField="label"
            valueField="value"
            value={form.login_via || null}
            placeholder="Pilih email / nomor telepon"
            mode="modal"
            maxHeight={220}
            inverted={false}
            onChange={(item) =>
              setForm({
                ...form,
                login_via: item.value,
              })
            }
          />

          <Text style={styles.label}>E-Wallet</Text>
          {walletsError ? (
            <Text style={styles.walletHint}>
              Pengaturan E-Wallet belum dapat dimuat. Buka Profil → Biaya Admin.
            </Text>
          ) : null}

          <Dropdown
            style={styles.dropdown}
            containerStyle={styles.dropdownMenu}
            placeholderStyle={styles.dropdownText}
            selectedTextStyle={styles.dropdownText}
            data={ewalletOptions}
            disable={walletsLoading || walletsError}
            labelField="label"
            valueField="value"
            value={form.ewallet}
            mode="modal"
            maxHeight={320}
            inverted={false}
            onChange={(item) =>
              setForm({
                ...form,
                ewallet: item.value,
              })
            }
          />
        </View>

        <TouchableOpacity
          style={styles.saveBtn}
          onPress={handleSave}
          disabled={mutation.isPending}
        >
          <Save size={18} color="#FFFFFF" />

          <Text style={styles.saveText}>
            {mutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  errorState: { marginHorizontal: 20, marginTop: 24 },

  content: {
    padding: 20,
    paddingBottom: 120,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.text,
  },

  statusCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.card,
    padding: 20,
    marginBottom: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    ...SHADOW.card,
  },

  statusTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },

  statusText: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: "700",
  },

  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.card,
    padding: 20,
    ...SHADOW.card,
  },

  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
    marginBottom: 8,
    marginTop: 14,
  },

  input: {
    height: 56,
    borderRadius: RADIUS.control,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    color: COLORS.text,
  },

  walletHint: {
    marginBottom: 8,
    color: COLORS.danger,
    fontSize: 11,
  },

  dropdown: {
    height: 56,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.control,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
  },

  dropdownMenu: {
    borderRadius: RADIUS.card,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  dropdownText: {
    fontSize: 15,
    color: COLORS.text,
  },

  saveBtn: {
    height: 56,
    borderRadius: RADIUS.control,
    backgroundColor: COLORS.primary,
    marginTop: 24,

    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    gap: 10,

    ...SHADOW.card,
  },

  saveText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
});
