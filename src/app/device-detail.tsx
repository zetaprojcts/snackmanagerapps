import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit,
  LockKeyhole,
  Mail,
  Phone,
  Wallet,
} from "lucide-react-native";
import React, { useEffect, useMemo, useState } from "react";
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
import { LineChart } from "react-native-gifted-charts";
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import EmptyState from "../components/ui/EmptyState";
import AppDatePickerModal from "../components/ui/AppDatePickerModal";
import { DeviceDetailSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../features/auth/AuthProvider";
import {
  getDeviceBrandImage,
  getDeviceDetail,
} from "../features/devices/api";
import { formatLocalDate } from "../features/transactions/history";
import { COLORS, RADIUS, SHADOW } from "../theme";

if (Platform.OS === "android") {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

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
  const [chartVisiblePoints, setChartVisiblePoints] = useState<7 | 14>(7);
  const [selectedChartIndex, setSelectedChartIndex] = useState<number | null>(null);
  const [chartViewportWidth, setChartViewportWidth] = useState(0);
  const chartViewportSliderProgress = useSharedValue(0);
  const chartViewportSliderStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: chartViewportSliderProgress.value * 40 }],
  }));

  useEffect(() => {
    chartViewportSliderProgress.value = withTiming(
      chartVisiblePoints === 14 ? 1 : 0,
      {
        duration: 240,
        easing: Easing.out(Easing.cubic),
      },
    );
  }, [chartVisiblePoints, chartViewportSliderProgress]);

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
  const imageSource = getDeviceBrandImage(device?.brand);

  const animateLayout = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  };

  const parseLocalDate = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  };

  const chartBuckets = useMemo(() => {
    const result: {
      start: Date;
      end: Date;
      income: number;
      payment: number;
    }[] = [];

    const current = new Date(periodRange.start);
    while (current <= periodRange.end) {
      const date = new Date(current);
      let income = 0;
      let payment = 0;

      for (const item of dailyTotals) {
        const itemDate = parseLocalDate(item.trx_date);
        if (itemDate.getTime() === date.getTime()) {
          income += Number(item.income_amount || 0);
          payment += Number(item.payment_amount || 0);
        }
      }

      result.push({
        start: date,
        end: date,
        income,
        payment,
      });
      current.setDate(current.getDate() + 1);
    }

    return result;
  }, [dailyTotals, periodRange.end, periodRange.start]);

  const chartData = chartBuckets.map((bucket) => {
    const value = metricTab === "income" ? bucket.income : bucket.payment;
    const day = bucket.start.getDate();
    const month = bucket.start.getMonth() + 1;
    const monthShort = bucket.start.toLocaleDateString("id-ID", {
      month: "short",
    });

    const label =
      periodFilter === "7days"
        ? `${day} ${monthShort}`
        : periodFilter === "this_month" || periodFilter === "last_month"
          ? `${day}`
          : `${day}/${month}`;

    return {
      value,
      label,
    };
  });

  const chartYAxisLabelWidth = 48;
  const chartMeasuredWidth = chartViewportWidth > 0 ? chartViewportWidth : 320;
  const chartPlotWidth = Math.max(220, chartMeasuredWidth - chartYAxisLabelWidth);
  const chartInitialSpacing = 18;
  const chartEndSpacing = 18;
  const requestedVisiblePoints =
    periodFilter === "7days" ? 7 : chartVisiblePoints;
  const effectiveVisiblePoints = Math.max(
    1,
    Math.min(requestedVisiblePoints, Math.max(chartData.length, 1)),
  );
  const chartPointSpacing =
    effectiveVisiblePoints <= 1
      ? chartPlotWidth - chartInitialSpacing - chartEndSpacing
      : Math.max(
          14,
          (chartPlotWidth - chartInitialSpacing - chartEndSpacing) /
            (effectiveVisiblePoints - 1),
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
    const niceMultiplier =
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

  const selectedChartBucket =
    selectedChartIndex == null ? null : chartBuckets[selectedChartIndex] ?? null;
  const selectedChartValue = selectedChartBucket
    ? metricTab === "income"
      ? selectedChartBucket.income
      : selectedChartBucket.payment
    : 0;

  const formatChartBucketDate = (start: Date, end: Date) => {
    if (start.getTime() === end.getTime()) {
      return start.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }

    if (
      start.getMonth() === end.getMonth() &&
      start.getFullYear() === end.getFullYear()
    ) {
      return `${start.getDate()}–${end.getDate()} ${start.toLocaleDateString(
        "id-ID",
        { month: "long" },
      )} ${start.getFullYear()}`;
    }

    return `${start.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
    })}–${end.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })}`;
  };

  useEffect(() => {
    setSelectedChartIndex(null);
  }, [metricTab, periodEnd, periodFilter, periodStart]);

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
              <Phone size={16} color={COLORS.textMuted} />
              <Text style={styles.infoText}>{device.phone_number || "-"}</Text>
            </View>
            <View style={styles.infoRow}>
              <Wallet size={16} color={COLORS.textMuted} />
              <Text style={styles.infoText}>{device.ewallet || "-"}</Text>
            </View>
            <View style={styles.infoRow}>
              <LockKeyhole size={16} color={COLORS.textMuted} />
              <Text style={styles.infoText}>
                {device.login_via === "email"
                  ? "Login via Email"
                  : device.login_via === "phone"
                    ? "Login via Nomor Telepon"
                    : "-"}
              </Text>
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
              {periodFilter !== "7days" && (
                <View style={styles.chartViewportToolbar}>
                  <View style={styles.chartViewportOptions}>
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.chartViewportIndicator,
                        chartViewportSliderStyle,
                      ]}
                    />
                    {([7, 14] as const).map((option) => {
                      const isActive = chartVisiblePoints === option;
                      return (
                        <TouchableOpacity
                          key={option}
                          accessibilityLabel={`Tampilkan ${option} titik data sekaligus`}
                          accessibilityRole="button"
                          activeOpacity={0.8}
                          style={styles.chartViewportButton}
                          onPress={() => {
                            if (option === chartVisiblePoints) return;
                            LayoutAnimation.configureNext(
                              LayoutAnimation.Presets.easeInEaseOut,
                            );
                            setSelectedChartIndex(null);
                            setChartVisiblePoints(option);
                          }}
                        >
                          <Text
                            style={[
                              styles.chartViewportButtonText,
                              isActive && styles.chartViewportButtonTextActive,
                            ]}
                          >
                            {option}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              <View
                style={[
                  styles.chartInfoBar,
                  !selectedChartBucket && styles.chartInfoBarHidden,
                ]}
              >
                {selectedChartBucket && (
                  <>
                    <Text style={styles.chartInfoTitle} numberOfLines={1}>
                      {metricTab === "income" ? "Pendapatan" : "Penarikan"}{" "}
                      {formatChartBucketDate(
                        selectedChartBucket.start,
                        selectedChartBucket.end,
                      )}
                    </Text>
                    <Text style={styles.chartInfoValue} numberOfLines={1}>
                      {selectedChartValue.toLocaleString("id-ID")}
                    </Text>
                  </>
                )}
              </View>

              <View
                style={styles.chartCanvas}
                onLayout={(event) => {
                  const nextWidth = event.nativeEvent.layout.width;
                  if (Math.abs(nextWidth - chartViewportWidth) > 1) {
                    setChartViewportWidth(nextWidth);
                  }
                }}
              >
                <LineChart
                  key={`chart-${metricTab}-${periodFilter}-${periodStart}-${periodEnd}-${chartData.length}`}
                  data={chartData}
                  width={chartPlotWidth}
                  height={160}
                  spacing={chartPointSpacing}
                  initialSpacing={chartInitialSpacing}
                  endSpacing={chartEndSpacing}
                  noOfSections={5}
                  maxValue={chartMaxValue}
                  stepValue={yAxisStep}
                  yAxisLabelTexts={yAxisLabelTexts}
                  yAxisLabelWidth={chartYAxisLabelWidth}
                  yAxisThickness={0}
                  xAxisThickness={1}
                  xAxisColor="#E2E8F0"
                  rulesType="dashed"
                  rulesColor="#CBD5E1"
                  rulesThickness={1}
                  dashWidth={5}
                  dashGap={5}
                  areaChart
                  color={COLORS.primary}
                  thickness={2.5}
                  startFillColor={COLORS.primary}
                  endFillColor={COLORS.primary}
                  startOpacity={0.16}
                  endOpacity={0.025}
                  dataPointsRadius={0}
                  dataPointsColor={COLORS.primary}
                  focusEnabled
                  showDataPointOnFocus
                  showStripOnFocus
                  stripOverDataPoints={false}
                  stripHeight={160}
                  stripWidth={1}
                  stripColor={COLORS.primary}
                  stripOpacity={0.55}
                  focusedDataPointShape="circular"
                  focusedDataPointRadius={5.5}
                  focusedDataPointColor={COLORS.primary}
                  unFocusOnPressOut={false}
                  onFocus={(_item: unknown, index: number) => {
                    setSelectedChartIndex(index);
                  }}
                  isAnimated
                  animationDuration={620}
                  animateOnDataChange
                  onDataChangeAnimationDuration={420}
                  showScrollIndicator={false}
                  nestedScrollEnabled
                  xAxisTextNumberOfLines={2}
                  xAxisLabelsHeight={22}
                  xAxisLabelTextStyle={{
                    color: COLORS.textMuted,
                    fontSize:
                      periodFilter === "custom" && requestedVisiblePoints === 14
                        ? 8
                        : requestedVisiblePoints === 14
                          ? 9
                          : 10,
                    lineHeight: 12,
                    textAlign: "center",
                  }}
                  yAxisTextStyle={{ color: COLORS.textMuted, fontSize: 11 }}
                />
              </View>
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
    paddingHorizontal: 12,
    paddingBottom: 18,
    paddingTop: 12,
    marginHorizontal: 20,
    ...SHADOW.card,
  },
  chartViewportToolbar: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
    marginBottom: 8,
  },
  chartViewportOptions: {
    position: "relative",
    width: 84,
    height: 32,
    padding: 2,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    backgroundColor: COLORS.softBlue,
    borderWidth: 1,
    borderColor: "#C7D2FE",
    overflow: "hidden",
  },
  chartViewportIndicator: {
    position: "absolute",
    left: 2,
    top: 2,
    width: 40,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
  },
  chartViewportButton: {
    flex: 1,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  chartViewportButtonText: {
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.primary,
  },
  chartViewportButtonTextActive: {
    color: "#FFFFFF",
  },
  chartInfoBar: {
    minHeight: 38,
    marginBottom: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "rgba(13, 71, 255, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(13, 71, 255, 0.12)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  chartInfoBarHidden: {
    backgroundColor: "transparent",
    borderColor: "transparent",
  },
  chartInfoTitle: {
    flex: 1,
    color: COLORS.text,
    fontSize: 11,
    fontWeight: "700",
  },
  chartInfoValue: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: "800",
    textAlign: "right",
  },
  chartCanvas: {
    width: "100%",
    minHeight: 216,
    overflow: "hidden",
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
