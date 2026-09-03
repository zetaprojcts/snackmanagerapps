SnackHub Update v2.1.0
======================

App version         : 2.1.0
Android versionCode : 35
iOS buildNumber     : 35
Suggested Git tag   : v2.1.0

Main update
-----------
Device Detail now uses the agreed interactive line/area chart in place of the
previous bar chart. Existing date filters are intentionally unchanged.

Chart interaction
-----------------
- Blue line with no permanent point markers.
- Soft transparent blue area below the line.
- Dashed horizontal grid remains visible.
- Tap a point to show the blue marker + vertical guide.
- A fixed soft-blue info bar appears above the chart instead of a floating tooltip.
- 7 / 14 / 20 controls change how many data points are visible at once.
- Default viewport: 7.
- Horizontal scrolling remains available for all off-screen dates.
- Custom ranges use 5-day buckets with two-line date/month labels.

No Supabase/database migration is needed.
