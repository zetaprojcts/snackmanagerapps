# SnackHub v2.1.1

## Line Chart Readability & Interaction Fixes

- Custom date-range charts now use one point per calendar day instead of five-day buckets.
- Custom range X-axis labels use compact `day/month` values such as `1/7`, `2/7`, `3/7`, then `1/8`, `2/8`, and so on.
- Bulan Ini and Bulan Lalu charts now use day numbers only (`1`, `2`, `3`, ...), since the month context is already shown by the selected period.
- The 7 Hari chart keeps its existing seven-day labels and no longer shows viewport-density controls.
- Removed the 20-point viewport option. Long-period charts now provide only 7 and 14 visible-point modes.
- Replaced the separate circular 7/14/20 buttons with a compact capsule segmented control for 7 and 14.
- Added a smooth sliding blue selection indicator when switching between 7 and 14 visible points.
- Fixed the focused chart marker so tapping a date shows both the blue circular marker and the vertical guide line.
- Kept horizontal chart scrolling enabled, so all dates remain reachable regardless of the selected viewport density.
- Existing period filters and the line/area chart visual style remain unchanged.

## Version

- Application version: 2.1.1
- Android versionCode: 36
- iOS buildNumber: 36

## Database

- No database schema, RLS, RPC, or Supabase migration changes are required for this release.
