import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  CheckCircle2,
  ChevronLeft,
  Pencil,
  Plus,
  WalletCards,
  X,
} from "lucide-react-native";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "../features/auth/AuthProvider";
import {
  createEwalletSetting,
  type EwalletSetting,
  findEwalletSetting,
  getEwalletSettings,
  updateEwalletSetting,
} from "../features/ewallets/api";
import { COLORS, RADIUS, SHADOW } from "../theme";

type EditorDraft = {
  name: string;
  adminFee: string;
  isActive: boolean;
};

const emptyDraft = (): EditorDraft => ({
  name: "",
  adminFee: "0",
  isActive: true,
});

const sanitizeAmount = (value: string) => value.replace(/[^0-9]/g, "");

export default function WalletSettingsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ wallet?: string }>();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const deepLinkHandled = useRef(false);

  const [editorVisible, setEditorVisible] = useState(false);
  const [editingWallet, setEditingWallet] = useState<EwalletSetting | null>(null);
  const [draft, setDraft] = useState<EditorDraft>(emptyDraft());
  const [editorError, setEditorError] = useState<string | null>(null);

  const {
    data: settings,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["tenant", user?.id, "ewallet-settings"],
    queryFn: getEwalletSettings,
    enabled: Boolean(user),
  });

  const sortedSettings = useMemo(
    () =>
      [...(settings ?? [])].sort((a, b) => {
        if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
        return a.name.localeCompare(b.name, "id-ID", { sensitivity: "base" });
      }),
    [settings],
  );

  const openAdd = () => {
    setEditingWallet(null);
    setDraft(emptyDraft());
    setEditorError(null);
    setEditorVisible(true);
  };

  const openEdit = (wallet: EwalletSetting) => {
    setEditingWallet(wallet);
    setDraft({
      name: wallet.name,
      adminFee: String(wallet.admin_fee),
      isActive: wallet.is_active,
    });
    setEditorError(null);
    setEditorVisible(true);
  };

  useEffect(() => {
    if (deepLinkHandled.current || settings === undefined || !params.wallet) {
      return;
    }

    deepLinkHandled.current = true;
    const target = findEwalletSetting(settings, params.wallet);

    if (target) {
      setEditingWallet(target);
      setDraft({
        name: target.name,
        adminFee: String(target.admin_fee),
        isActive: target.is_active,
      });
    } else {
      setEditingWallet(null);
      setDraft({
        name: String(params.wallet).trim(),
        adminFee: "0",
        isActive: true,
      });
    }

    setEditorError(null);
    setEditorVisible(true);
  }, [params.wallet, settings]);

  const closeEditor = () => {
    if (saveMutation.isPending) return;
    setEditorVisible(false);
    setEditorError(null);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const cleanName = draft.name.trim().replace(/\s+/g, " ");
      const adminFee = Number(draft.adminFee || "0");

      if (!cleanName) {
        throw new Error("Nama E-Wallet wajib diisi.");
      }

      if (!Number.isSafeInteger(adminFee) || adminFee < 0) {
        throw new Error("Biaya admin harus berupa angka bulat mulai dari Rp 0.");
      }

      if (editingWallet) {
        return updateEwalletSetting({
          id: editingWallet.id,
          name: cleanName,
          adminFee,
          isActive: draft.isActive,
        });
      }

      return createEwalletSetting({
        name: cleanName,
        adminFee,
        isActive: draft.isActive,
      });
    },
    onSuccess: async (saved) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["tenant", user?.id, "ewallet-settings"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["tenant", user?.id, "devices"],
        }),
      ]);

      setEditorVisible(false);
      setEditingWallet(null);
      setDraft(emptyDraft());
      setEditorError(null);

      Alert.alert(
        "Berhasil",
        `Biaya admin ${saved.name} disimpan sebesar Rp ${saved.admin_fee.toLocaleString("id-ID")}.`,
      );
    },
    onError: (mutationError) => {
      setEditorError(
        mutationError instanceof Error
          ? mutationError.message
          : "Pengaturan E-Wallet tidak dapat disimpan.",
      );
    },
  });

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/account");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityLabel="Kembali"
          accessibilityRole="button"
          onPress={handleBack}
          style={styles.iconButton}
        >
          <ChevronLeft size={27} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Biaya Admin</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.introCard}>
          <WalletCards size={22} color={COLORS.primary} />
          <View style={styles.introCopy}>
            <Text style={styles.introTitle}>Pengaturan E-Wallet</Text>
            <Text style={styles.introText}>
              Atur biaya admin setiap metode penarikan. Nilai Rp 0 tetap valid
              setelah disimpan.
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator color={COLORS.primary} />
            <Text style={styles.stateText}>Memuat pengaturan E-Wallet...</Text>
          </View>
        ) : isError ? (
          <View style={styles.stateBox}>
            <Text style={styles.errorTitle}>Gagal memuat pengaturan</Text>
            <Text style={styles.stateText}>
              {error instanceof Error ? error.message : "Silakan coba kembali."}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void refetch()}
              style={styles.retryButton}
            >
              <Text style={styles.retryText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.list}>
            {sortedSettings.map((wallet) => (
              <TouchableOpacity
                accessibilityLabel={`Atur ${wallet.name}`}
                accessibilityRole="button"
                activeOpacity={0.8}
                key={wallet.id}
                onPress={() => openEdit(wallet)}
                style={styles.walletCard}
              >
                <View style={styles.walletIcon}>
                  <WalletCards size={20} color={COLORS.primary} />
                </View>
                <View style={styles.walletInfo}>
                  <View style={styles.walletTitleRow}>
                    <Text numberOfLines={1} style={styles.walletName}>
                      {wallet.name}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        wallet.is_active
                          ? styles.activeBadge
                          : styles.inactiveBadge,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          wallet.is_active
                            ? styles.activeText
                            : styles.inactiveText,
                        ]}
                      >
                        {wallet.is_active ? "Aktif" : "Nonaktif"}
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.feeText,
                      !wallet.fee_configured && styles.unconfiguredText,
                    ]}
                  >
                    {wallet.fee_configured
                      ? `Biaya admin Rp ${wallet.admin_fee.toLocaleString("id-ID")}`
                      : "Biaya admin belum diatur"}
                  </Text>
                </View>
                <Pencil size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TouchableOpacity
          accessibilityRole="button"
          activeOpacity={0.82}
          onPress={openAdd}
          style={styles.addButton}
        >
          <Plus size={20} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Tambah E-Wallet</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={closeEditor}
        transparent
        visible={editorVisible}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={closeEditor}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.editorCard}>
            <View style={styles.editorHeader}>
              <View>
                <Text style={styles.editorTitle}>
                  {editingWallet ? "Edit E-Wallet" : "Tambah E-Wallet"}
                </Text>
                <Text style={styles.editorSubtitle}>
                  Biaya admin dapat diubah kapan saja.
                </Text>
              </View>
              <TouchableOpacity
                accessibilityLabel="Tutup"
                accessibilityRole="button"
                disabled={saveMutation.isPending}
                onPress={closeEditor}
                style={styles.closeButton}
              >
                <X size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Nama E-Wallet</Text>
            <TextInput
              autoCapitalize="words"
              editable={!saveMutation.isPending}
              maxLength={40}
              onChangeText={(value) => {
                setEditorError(null);
                setDraft((current) => ({ ...current, name: value }));
              }}
              placeholder="Contoh: DANA"
              placeholderTextColor={COLORS.textMuted}
              style={styles.input}
              value={draft.name}
            />

            <Text style={styles.label}>Biaya Admin</Text>
            <View style={styles.amountInput}>
              <Text style={styles.currency}>Rp</Text>
              <TextInput
                editable={!saveMutation.isPending}
                keyboardType="number-pad"
                onChangeText={(value) => {
                  setEditorError(null);
                  setDraft((current) => ({
                    ...current,
                    adminFee: sanitizeAmount(value),
                  }));
                }}
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
                style={styles.amountField}
                value={draft.adminFee}
              />
            </View>
            <Text style={styles.helperText}>
              Simpan Rp 0 jika metode ini memang tidak memiliki biaya admin.
            </Text>

            <View style={styles.statusControl}>
              <View style={styles.statusCopy}>
                <Text style={styles.statusControlTitle}>Status E-Wallet</Text>
                <Text style={styles.statusControlText}>
                  E-Wallet nonaktif tidak dapat digunakan untuk penarikan baru.
                </Text>
              </View>
              <Switch
                disabled={saveMutation.isPending}
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, isActive: value }))
                }
                value={draft.isActive}
              />
            </View>

            {editorError ? (
              <View accessibilityRole="alert" style={styles.editorErrorBox}>
                <Text style={styles.editorErrorText}>{editorError}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={0.84}
              disabled={saveMutation.isPending}
              onPress={() => saveMutation.mutate()}
              style={[
                styles.saveButton,
                saveMutation.isPending && styles.disabledButton,
              ]}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <CheckCircle2 size={20} color="#FFFFFF" />
              )}
              <Text style={styles.saveButtonText}>
                {saveMutation.isPending ? "Menyimpan..." : "Simpan"}
              </Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  header: {
    height: 56,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: COLORS.text, fontSize: 19, fontWeight: "800" },
  headerSpacer: { width: 44 },
  content: { padding: 20, paddingBottom: 56 },
  introCard: {
    flexDirection: "row",
    gap: 12,
    padding: 16,
    marginBottom: 18,
    borderRadius: RADIUS.card,
    backgroundColor: "rgba(13, 71, 255, 0.08)",
  },
  introCopy: { flex: 1 },
  introTitle: { color: COLORS.text, fontSize: 15, fontWeight: "800" },
  introText: {
    marginTop: 4,
    color: COLORS.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  stateBox: {
    minHeight: 130,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 18,
    borderRadius: RADIUS.card,
    backgroundColor: "#FFFFFF",
  },
  errorTitle: { color: COLORS.text, fontSize: 14, fontWeight: "800" },
  stateText: { color: COLORS.textMuted, fontSize: 12, textAlign: "center" },
  retryButton: {
    minHeight: 42,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  retryText: { color: "#FFFFFF", fontSize: 12, fontWeight: "700" },
  list: { gap: 10 },
  walletCard: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: RADIUS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#FFFFFF",
  },
  walletIcon: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(13, 71, 255, 0.09)",
  },
  walletInfo: { flex: 1, minWidth: 0 },
  walletTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  walletName: { flex: 1, color: COLORS.text, fontSize: 15, fontWeight: "800" },
  feeText: { marginTop: 5, color: COLORS.textMuted, fontSize: 12 },
  unconfiguredText: { color: COLORS.warning, fontWeight: "700" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADIUS.full },
  activeBadge: { backgroundColor: "rgba(22, 163, 74, 0.10)" },
  inactiveBadge: { backgroundColor: "rgba(100, 116, 139, 0.12)" },
  statusText: { fontSize: 10, fontWeight: "800" },
  activeText: { color: COLORS.success },
  inactiveText: { color: COLORS.textMuted },
  addButton: {
    height: 52,
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: RADIUS.control,
    backgroundColor: COLORS.primary,
  },
  addButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
    backgroundColor: "rgba(15, 23, 42, 0.48)",
  },
  editorCard: {
    padding: 20,
    borderRadius: RADIUS.card,
    backgroundColor: "#FFFFFF",
    ...SHADOW.card,
  },
  editorHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 8,
  },
  editorTitle: { color: COLORS.text, fontSize: 19, fontWeight: "800" },
  editorSubtitle: { marginTop: 3, color: COLORS.textMuted, fontSize: 12 },
  closeButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
  },
  label: {
    marginTop: 16,
    marginBottom: 7,
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  input: {
    height: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.control,
    color: COLORS.text,
    backgroundColor: "#FFFFFF",
    fontSize: 15,
  },
  amountInput: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.control,
    backgroundColor: "#FFFFFF",
  },
  currency: { color: COLORS.text, fontSize: 15, fontWeight: "800" },
  amountField: { flex: 1, height: "100%", marginLeft: 8, color: COLORS.text, fontSize: 15 },
  helperText: { marginTop: 6, color: COLORS.textMuted, fontSize: 11, lineHeight: 16 },
  statusControl: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 18,
    padding: 14,
    borderRadius: RADIUS.control,
    backgroundColor: COLORS.background,
  },
  statusCopy: { flex: 1 },
  statusControlTitle: { color: COLORS.text, fontSize: 13, fontWeight: "800" },
  statusControlText: { marginTop: 3, color: COLORS.textMuted, fontSize: 11, lineHeight: 16 },
  editorErrorBox: {
    marginTop: 14,
    padding: 11,
    borderRadius: RADIUS.control,
    backgroundColor: "rgba(220, 38, 38, 0.08)",
  },
  editorErrorText: { color: COLORS.danger, fontSize: 12, fontWeight: "600" },
  saveButton: {
    height: 50,
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: RADIUS.control,
    backgroundColor: COLORS.primary,
  },
  disabledButton: { opacity: 0.6 },
  saveButtonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
});
