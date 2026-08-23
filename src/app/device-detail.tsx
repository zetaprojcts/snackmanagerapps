import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit,
  Mail,
  Wallet,
} from "lucide-react-native";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Image,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import { BarChart } from "react-native-gifted-charts";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import EmptyState from "../components/ui/EmptyState";
import AppDatePickerModal from "../components/ui/AppDatePickerModal";
import { DeviceDetailSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../features/auth/AuthProvider";
import { getDeviceDetail } from "../features/devices/api";
import { formatLocalDate } from "../features/transactions/history";
import { COLORS, RADIUS, SHADOW } from "../theme";

if (Platform.OS === "android") {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

const BRAND_IMAGES: Record<string, any> = {
  Samsung: require("../../assets/devices/samsung.png"),
  Oppo: require("../../assets/devices/oppo.png"),
  Vivo: require("../../assets/devices/vivo.png"),
  Xiaomi: require("../../assets/devices/xiaomi.png"),
  Realme: require("../../assets/devices/realme.png"),
  Infinix: require("../../assets/devices/infinix.png"),
};

const DEFAULT_IMAGE = require("../../assets/devices/default.png");
const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

type DevicePeriodFilter = "7days" | "this_month" | "last_month" | "custom";

const getPeriodRange = (
  filter: DevicePeriodFilter,
  customStartDate: Date,
  customEndDate: Date,
  now = new Date(),
) => {
  if (filter === "7days") {
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    return { start, end };
  }

  if (filter === "this_month") {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 0),
    };
  }

  if (filter === "last_month") {
    return {
      start: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      end: new Date(now.getFullYear(), now.getMonth(), 0),
    };
  }

  const startCandidate = new Date(
    customStartDate.getFullYear(),
    customStartDate.getMonth(),
    customStartDate.getDate(),
  );
  const endCandidate = new Date(
    customEndDate.getFullYear(),
    customEndDate.getMonth(),
    customEndDate.getDate(),
  );

  return startCandidate <= endCandidate
    ? { start: startCandidate, end: endCandidate }
    : { start: endCandidate, end: startCandidate };
};

export default function DeviceDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/(tabs)/devices");
  };
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [metricTab, setMetricTab] = useState<"income" | "payment">("income");
  const [periodFilter, setPeriodFilter] = useState<DevicePeriodFilter>("7days");
  const [showCustomDateModal, setShowCustomDateModal] = useState(false);
  const [customStartDate, setCustomStartDate] = useState<Date>(new Date());
  const [customEndDate, setCustomEndDate] = useState<Date>(new Date());
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);

  const periodRange = useMemo(
    () => getPeriodRange(periodFilter, customStartDate, customEndDate),
    [periodFilter, customStartDate, customEndDate],
  );
  const periodStart = formatLocalDate(periodRange.start);
  const periodEnd = formatLocalDate(periodRange.end);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: [
      "tenant",
      user?.id,
      "device-detail",
      id,
      periodStart,
      periodEnd,
    ],
    queryFn: () => getDeviceDetail(id as string, periodStart, periodEnd),
    enabled: Boolean(user && id),
  });

  const device = data?.device;
  const dailyTotals = useMemo(
    () => data?.dailyTotals ?? [],
    [data?.dailyTotals],
  );
  const totalIncome = data?.totalIncome ?? 0;
  const totalPayment = data?.totalPayment ?? 0;
  const balance = data?.balance ?? 0;
  const imageSource = BRAND_IMAGES[device?.brand || ""] || DEFAULT_IMAGE;

  const animateLayout = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };

  const rangeDays = useMemo(
    () =>
      Math.floor(
        (periodRange.end.getTime() - periodRange.start.getTime()) /
          (24 * 60 * 60 * 1000),
      ) + 1,
    [periodRange.end, periodRange.start],
  );

  const chartGranularity: "day" | "week" | "month" =
    rangeDays <= 31 ? "day" : rangeDays <= 120 ? "week" : "month";

  const parseLocalDate = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const chartBuckets = useMemo(() => {
    const result: {
      start: Date;
      end: Date;
      label: string;
      income: number;
      payment: number;
    }[] = [];

    const addBucket = (start: Date, end: Date, label: string) => {
      let income = 0;
      let payment = 0;

      for (const item of dailyTotals) {
        const itemDate = parseLocalDate(item.trx_date);
        if (itemDate >= start && itemDate <= end) {
          income += Number(item.income_amount || 0);
          payment += Number(item.payment_amount || 0);
        }
      }

      result.push({ start, end, label, income, payment });
    };

    if (chartGranularity === "day") {
      const current = new Date(periodRange.start);
      while (current <= periodRange.end) {
        const date = new Date(current);
        let label = date.getDate().toString();

        if (periodFilter === "7days" || rangeDays <= 7) {
          label = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][
            date.getDay()
          ];
        } else if (periodFilter === "custom") {
          label = date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "short",
          });
        }

        addBucket(date, date, label);
        current.setDate(current.getDate() + 1);
      }
      return result;
    }

    if (chartGranularity === "week") {
      let current = new Date(periodRange.start);
      while (current <= periodRange.end) {
        const bucketStart = new Date(current);
        const bucketEnd = new Date(current);
        bucketEnd.setDate(bucketEnd.getDate() + 6);
        if (bucketEnd > periodRange.end) {
          bucketEnd.setTime(periodRange.end.getTime());
        }

        const startLabel = bucketStart.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
        });
        const endLabel = bucketEnd.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
        });
        addBucket(bucketStart, bucketEnd, `${startLabel}–${endLabel}`);
        current = new Date(bucketEnd);
        current.setDate(current.getDate() + 1);
      }
      return result;
    }

    let monthCursor = new Date(
      periodRange.start.getFullYear(),
      periodRange.start.getMonth(),
      1,
    );
    while (monthCursor <= periodRange.end) {
      const bucketStart = new Date(
        monthCursor.getFullYear(),
        monthCursor.getMonth(),
        monthCursor.getMonth() === periodRange.start.getMonth() &&
        monthCursor.getFullYear() === periodRange.start.getFullYear()
          ? periodRange.start.getDate()
          : 1,
      );
      const naturalEnd = new Date(
        monthCursor.getFullYear(),
        monthCursor.getMonth() + 1,
        0,
      );
      const bucketEnd = naturalEnd > periodRange.end
        ? new Date(periodRange.end)
        : naturalEnd;
      const label = monthCursor.toLocaleDateString("id-ID", {
        month: "short",
        ...(periodRange.start.getFullYear() !== periodRange.end.getFullYear()
          ? { year: "2-digit" as const }
          : {}),
      });
      addBucket(bucketStart, bucketEnd, label);
      monthCursor = new Date(
        monthCursor.getFullYear(),
        monthCursor.getMonth() + 1,
        1,
      );
    }

    return result;
  }, [
    chartGranularity,
    dailyTotals,
    periodFilter,
    periodRange.end,
    periodRange.start,
    rangeDays,
  ]);

  const currentBarWidth = chartGranularity === "day" && rangeDays <= 7 ? 22 : 16;
  const chartSpacing = chartGranularity === "day" && rangeDays <= 7 ? 20 : 14;

  // Gifted Charts renders the tooltip inside the chart's own horizontal bounds.
  // Give the first/last bars a real horizontal gutter, then nudge only the
  // first tooltip inward. The final bar is handled by
  // leftShiftForLastIndexTooltip on <BarChart />.
  const tooltipEdgeGutter = 58;
  const tooltipEdgeShift = 34;

  const chartData = chartBuckets.map((bucket, index) => {
    const totalValue = metricTab === "income" ? bucket.income : bucket.payment;
    return {
      value: totalValue,
      label: bucket.label,
      frontColor:
        totalValue === 0
          ? "#E2E8F0"
          : metricTab === "income"
            ? COLORS.primary
            : COLORS.warning,
      // Positive values shift tooltips left; a negative value shifts right.
      // Only the first bar needs the rightward correction.
      leftShiftForTooltip: index === 0 ? -tooltipEdgeShift : undefined,
    };
  });

  const chartWidth = Math.max(
    285,
    chartData.length * (currentBarWidth + chartSpacing) + tooltipEdgeGutter * 2,
  );

  const maxDataValue = chartData.reduce(
    (max, item) => Math.max(max, item.value),
    0,
  );
  const calculateYAxisStep = (max: number) => {
    if (max <= 0) return 10000;
    const roughStep = max / 5;
    const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const normalized = roughStep / mag;
    let niceMultiplier =
      normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
    return niceMultiplier * mag;
  };
  const yAxisStep = calculateYAxisStep(maxDataValue);
  const chartMaxValue = yAxisStep * 5;
  const yAxisLabelTexts = [
    "0",
    (yAxisStep * 1).toLocaleString("id-ID"),
    (yAxisStep * 2).toLocaleString("id-ID"),
    (yAxisStep * 3).toLocaleString("id-ID"),
    (yAxisStep * 4).toLocaleString("id-ID"),
    (yAxisStep * 5).toLocaleString("id-ID"),
  ];

  const activities = useMemo(
    () =>
      (data?.activities ?? [])
        .filter((item) => item.type === metricTab)
        .slice(0, 10),
    [data?.activities, metricTab],
  );

  const formatDateDisplay = (date: Date) =>
    date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  if (isLoading)
    return (
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <DeviceDetailSkeleton />
        </ScrollView>
      </View>
    );
  if (isError)
    return (
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <EmptyState
          title="Gagal Memuat Detail"
          subtitle={
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan saat mengambil data perangkat."
          }
          actionLabel="Coba Lagi"
          onAction={() => void refetch()}
        />
      </View>
    );

  if (!device)
    return (
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <EmptyState
          title="Device Tidak Ditemukan"
          subtitle="Data perangkat tidak tersedia"
        />
      </View>
    );

  const isIncomeActive = metricTab === "income";
  const isPaymentActive = metricTab === "payment";

  const periodLabel =
    periodFilter === "7days"
      ? "7 Hari Terakhir"
      : periodFilter === "this_month"
        ? `Bulan Ini · ${periodRange.start.toLocaleDateString("id-ID", {
            month: "long",
            year: "numeric",
          })}`
        : periodFilter === "last_month"
          ? `Bulan Lalu · ${periodRange.start.toLocaleDateString("id-ID", {
              month: "long",
              year: "numeric",
            })}`
          : `${periodRange.start.toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })} – ${periodRange.end.toLocaleDateString("id-ID", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}`;

  return (
    <>
      <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
        <Animated.View entering={FadeInDown} style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <ChevronLeft size={24} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.title}>Detail Perangkat</Text>
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: "/edit-device",
                params: { id: device.id },
              })
            }
          >
            <Edit size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </Animated.View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 40 }}
        >
          <Animated.View entering={FadeInUp} style={styles.deviceCard}>
            <View style={styles.deviceTop}>
              <Image
                source={imageSource}
                style={styles.deviceImage}
                resizeMode="contain"
              />
              <View style={styles.deviceInfo}>
                <Text style={styles.deviceName}>{device.device_name}</Text>
                <Text style={styles.phoneNumber}>
                  {device.phone_number || "-"}
                </Text>
                <View
                  style={[
                    styles.statusChip,
                    {
                      backgroundColor: device.is_active
                        ? COLORS.success
                        : COLORS.danger,
                    },
                  ]}
                >
                  <Text style={styles.statusChipText}>
                    {device.is_active ? "Aktif" : "Nonaktif"}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <Mail size={16} color={COLORS.textMuted} />
              <Text style={styles.infoText}>{device.email || "-"}</Text>
            </View>
            <View style={styles.infoRow}>
              <Wallet size={16} color={COLORS.textMuted} />
              <Text style={styles.infoText}>{device.ewallet || "-"}</Text>
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(100)}
            style={styles.balanceHero}
          >
            <Text style={styles.balanceLabel}>Saldo Saat Ini</Text>
            <Text style={styles.balanceValue}>
              Rp {balance.toLocaleString("id-ID")}
            </Text>
          </Animated.View>

          <Text style={styles.periodContext}>Ringkasan · {periodLabel}</Text>

          <Animated.View
            entering={FadeInUp.delay(150)}
            style={styles.summaryRow}
          >
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.summaryCard,
                isIncomeActive ? styles.cardActive : styles.cardInactive,
              ]}
              onPress={() => {
                animateLayout();
                setMetricTab("income");

              }}
            >
              <Text
                style={[
                  styles.summaryLabel,
                  isIncomeActive ? styles.textWhite : styles.textDarkMuted,
                ]}
              >
                Pendapatan
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  isIncomeActive ? styles.textWhite : styles.textDark,
                ]}
              >
                Rp {totalIncome.toLocaleString("id-ID")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.summaryCard,
                isPaymentActive ? styles.cardActive : styles.cardInactive,
              ]}
              onPress={() => {
                animateLayout();
                setMetricTab("payment");

              }}
            >
              <Text
                style={[
                  styles.summaryLabel,
                  isPaymentActive ? styles.textWhite : styles.textDarkMuted,
                ]}
              >
                Penarikan
              </Text>
              <Text
                style={[
                  styles.summaryValue,
                  isPaymentActive ? styles.textWhite : styles.textDark,
                ]}
              >
                Rp {totalPayment.toLocaleString("id-ID")}
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(200)}
            style={styles.chartSection}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chartFilterContainer}
            >
              {[
                { id: "7days", label: "7 Hari" },
                { id: "this_month", label: "Bulan Ini" },
                { id: "last_month", label: "Bulan Lalu" },
                { id: "custom", label: "Tanggal...", isCustom: true },
              ].map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.filterChip,
                    periodFilter === item.id && styles.filterChipActive,
                  ]}
                  onPress={() => {
                    animateLayout();
                    if (item.isCustom) setShowCustomDateModal(true);
                    else setPeriodFilter(item.id as any);

                  }}
                >
                  {item.isCustom && (
                    <Calendar
                      size={12}
                      color={
                        periodFilter === item.id ? "#FFF" : COLORS.textMuted
                      }
                      style={{ marginRight: 6 }}
                    />
                  )}
                  <Text
                    style={[
                      styles.filterChipText,
                      periodFilter === item.id && styles.filterChipTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.chartContainer}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chartScrollContent}
              >
                <BarChart
                  key={`chart-${metricTab}-${periodFilter}-${chartGranularity}-${chartData.length}`}
                  data={chartData}
                  width={chartWidth}
                  height={160}
                  barWidth={currentBarWidth}
                  spacing={chartSpacing}
                  initialSpacing={tooltipEdgeGutter}
                  endSpacing={tooltipEdgeGutter}
                  noOfSections={5}
                  maxValue={chartMaxValue}
                  yAxisExtraHeight={20}
                  yAxisLabelTexts={yAxisLabelTexts}
                  yAxisLabelWidth={45}
                  yAxisThickness={0}
                  xAxisThickness={1}
                  rulesLength={chartWidth}
                  xAxisLength={chartWidth}
                  xAxisColor="#E2E8F0"
                  isAnimated
                  animationDuration={650}
                  autoCenterTooltip
                  leftShiftForLastIndexTooltip={tooltipEdgeShift}
                  renderTooltip={(item: any) => {
                    const value = Number(item?.value ?? 0);
                    if (value <= 0) return null;

                    return (
                      <Animated.View
                        entering={FadeIn.duration(160)}
                        style={styles.floatingTooltip}
                      >
                        <Text style={styles.floatingTooltipText} numberOfLines={1}>
                          Rp {value.toLocaleString("id-ID")}
                        </Text>
                      </Animated.View>
                    );
                  }}
                  xAxisLabelTextStyle={{
                    color: COLORS.textMuted,
                    fontSize: 10,
                    textAlign: "center",
                  }}
                  yAxisTextStyle={{ color: COLORS.textMuted, fontSize: 11 }}
                />
              </ScrollView>
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(250)}
            style={styles.activitySection}
          >
            <View style={styles.activityHeader}>
              <Text style={styles.sectionTitle}>Aktivitas Terbaru</Text>
            </View>
            {activities.length === 0 ? (
              <EmptyState
                title="Belum Ada Aktivitas"
                subtitle={`Tidak ada data ${isIncomeActive ? "pendapatan" : "penarikan"}`}
              />
            ) : (
              activities.map((item, index) => (
                <AnimatedTouchableOpacity
                  accessibilityLabel={`Buka detail ${item.type === "income" ? "pendapatan" : "penarikan"} tanggal ${new Date(item.trx_date).toLocaleDateString("id-ID")}`}
                  accessibilityRole="button"
                  activeOpacity={0.82}
                  key={item.id}
                  entering={FadeInUp.duration(300).delay(index * 40)}
                  onPress={() => {
                    if (item.type === "income") {
                      router.push({
                        pathname: "/income-detail",
                        params: { id: item.id },
                      });
                      return;
                    }

                    router.push({
                      pathname: "/payment-detail",
                      params: { id: item.id },
                    });
                  }}
                  style={styles.activityItem}
                >
                  <View>
                    <Text style={styles.activityType}>
                      {item.type === "income" ? "Pendapatan" : "Penarikan"}
                    </Text>
                    <Text style={styles.activityDate}>
                      {new Date(item.trx_date).toLocaleDateString("id-ID")}
                    </Text>
                  </View>
                  <View style={styles.activityTrailing}>
                    <Text
                      style={[
                        styles.activityAmount,
                        {
                          color:
                            item.type === "income"
                              ? COLORS.successText
                              : COLORS.warningText,
                        },
                      ]}
                    >
                      {item.type === "income" ? "+" : "-"} Rp{" "}
                      {item.amount.toLocaleString("id-ID")}
                    </Text>
                    <ChevronRight color={COLORS.textMuted} size={18} />
                  </View>
                </AnimatedTouchableOpacity>
              ))
            )}
          </Animated.View>
        </ScrollView>
      </View>
      <Modal
        visible={showCustomDateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCustomDateModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Pilih Rentang Tanggal</Text>
            <Text style={styles.modalLabel}>Dari Tanggal</Text>
            <TouchableOpacity
              style={styles.modalInputBox}
              onPress={() => setShowStartPicker(true)}
            >
              <Text style={styles.modalInputText}>
                {formatDateDisplay(customStartDate)}
              </Text>
            </TouchableOpacity>
            <Text style={styles.modalLabel}>Sampai Tanggal</Text>
            <TouchableOpacity
              style={styles.modalInputBox}
              onPress={() => setShowEndPicker(true)}
            >
              <Text style={styles.modalInputText}>
                {formatDateDisplay(customEndDate)}
              </Text>
            </TouchableOpacity>
            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.modalBtnCancel}
                onPress={() => setShowCustomDateModal(false)}
              >
                <Text style={styles.modalBtnCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnSave}
                onPress={() => {
                  const range = getPeriodRange(
                    "custom",
                    customStartDate,
                    customEndDate,
                  );
                  const rangeDays =
                    Math.floor(
                      (range.end.getTime() - range.start.getTime()) /
                        (24 * 60 * 60 * 1000),
                    ) + 1;

                  if (rangeDays > 366) {
                    Alert.alert(
                      "Rentang terlalu panjang",
                      "Pilih rentang maksimal 366 hari agar grafik tetap ringan.",
                    );
                    return;
                  }

                  setCustomStartDate(range.start);
                  setCustomEndDate(range.end);
                  setPeriodFilter("custom");

                  setShowCustomDateModal(false);
                }}
              >
                <Text style={styles.modalBtnSaveText}>Terapkan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <AppDatePickerModal
        onCancel={() => setShowStartPicker(false)}
        onConfirm={(date) => {
          setShowStartPicker(false);
          setCustomStartDate(date);
        }}
        title="Tanggal mulai"
        value={customStartDate}
        visible={showStartPicker}
      />
      <AppDatePickerModal
        onCancel={() => setShowEndPicker(false)}
        onConfirm={(date) => {
          setShowEndPicker(false);
          setCustomEndDate(date);
        }}
        title="Tanggal selesai"
        value={customEndDate}
        visible={showEndPicker}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: COLORS.background,
    zIndex: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.text,
  },
  deviceCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    borderRadius: RADIUS.card,
    padding: 20,
    ...SHADOW.card,
  },
  deviceTop: {
    flexDirection: "row",
  },
  deviceImage: {
    width: 72,
    height: 72,
  },
  deviceInfo: {
    flex: 1,
    marginLeft: 16,
  },
  deviceName: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  phoneNumber: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  statusChip: {
    alignSelf: "flex-start",
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  statusChipText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 10,
  },
  infoText: {
    flex: 1,
    flexWrap: "wrap",
    fontSize: 14,
    color: COLORS.text,
  },
  balanceHero: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.card,
    padding: 24,
    ...SHADOW.card,
  },
  balanceLabel: {
    color: "rgba(255,255,255,0.8)",
    fontSize: 14,
  },
  balanceValue: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "800",
    marginTop: 6,
  },
  periodContext: {
    marginHorizontal: 20,
    marginTop: 18,
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  summaryRow: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 16,
    gap: 12,
  },
  summaryCard: {
    flex: 1,
    borderRadius: RADIUS.card,
    padding: 18,
    ...SHADOW.card,
  },
  cardActive: {
    backgroundColor: COLORS.primary,
  },
  cardInactive: {
    backgroundColor: "#FFFFFF",
  },
  summaryLabel: {
    fontSize: 13,
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 8,
  },
  textWhite: {
    color: "#FFFFFF",
  },
  textDark: {
    color: COLORS.text,
  },
  textDarkMuted: {
    color: COLORS.textMuted,
  },
  chartSection: {
    marginTop: 24,
  },
  chartFilterContainer: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  filterChipTextActive: {
    color: "#FFFFFF",
  },
  chartContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.card,
    paddingLeft: 12,
    paddingRight: 12,
    paddingBottom: 20,
    paddingTop: 18,
    marginHorizontal: 20,
    ...SHADOW.card,
  },
  chartScrollContent: {
    // Keep a small buffer for the native BarChart tooltip without
    // creating a large empty area above the graph.
    paddingTop: 18,
    paddingRight: 12,
  },
  floatingTooltip: {
    minWidth: 82,
    maxWidth: 118,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: RADIUS.control,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  floatingTooltipText: {
    color: COLORS.text,
    fontSize: 11,
    fontWeight: "800",
    textAlign: "center",
  },
  activitySection: {
    marginHorizontal: 20,
    marginTop: 24,
  },
  activityHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.text,
  },
  activityItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.card,
    padding: 16,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    ...SHADOW.card,
  },
  activityType: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
  },
  activityDate: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 3,
  },
  activityAmount: {
    fontSize: 14,
    fontWeight: "700",
  },
  activityTrailing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  modalContent: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: RADIUS.sheet,
    padding: 24,
    ...SHADOW.card,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.text,
    marginBottom: 20,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
    marginBottom: 8,
  },
  modalInputBox: {
    height: 50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.control,
    paddingHorizontal: 16,
    marginBottom: 16,
    justifyContent: "center",
    backgroundColor: "#F8FAFC",
  },
  modalInputText: {
    color: COLORS.text,
    fontSize: 14,
    fontWeight: "500",
  },
  modalActionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 12,
    marginTop: 10,
  },
  modalBtnCancel: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: RADIUS.control,
    backgroundColor: "#F1F5F9",
  },
  modalBtnCancelText: {
    color: COLORS.textMuted,
    fontWeight: "700",
  },
  modalBtnSave: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: RADIUS.control,
    backgroundColor: COLORS.primary,
  },
  modalBtnSaveText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});
