# SnackHub v2.1.0

## Interactive Line Chart

- Replaced the device detail bar chart with an interactive blue line/area chart.
- Kept all existing period filters unchanged: 7 Hari, Bulan Ini, Bulan Lalu, and Tanggal....
- Added a soft transparent blue fill below the line while preserving the white area above it.
- Kept dashed horizontal grid lines visible for easier value comparison.
- Data-point circles stay hidden during the normal chart state.
- Tapping a data point shows only the selected blue marker and a vertical blue guide line.
- Replaced the floating tooltip with a fixed soft-blue information bar above the chart that shows the metric, selected date/range, and value.
- Added 7 / 14 / 20 viewport controls at the upper-right of the chart. The default is 7.
- Changing the viewport density redraws the chart smoothly without filtering or removing the underlying data.
- The chart remains horizontally scrollable so every date or range remains reachable.
- Daily labels keep every selected calendar day. At denser 14/20 views, the day and month are split over two lines to maintain readability.
- Custom date ranges are grouped into five-day calendar ranges and use two-line labels, for example `1–5 / Jul`, `6–10 / Jul`, then `1–5 / Agu` after crossing into August.
- A 31st day remains its own final bucket when applicable so the five-day grouping stays consistent.

## Version

- Application version: 2.1.0
- Android versionCode: 35
- iOS buildNumber: 35

## Database

- No database schema, RLS, RPC, or Supabase migration changes are required for this release.
