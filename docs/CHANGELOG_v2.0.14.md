# SnackHub v2.0.14

## Fixed
- Restored the missing cumulative brand-selector changes that were not included
  completely in the v2.0.13 patch package.
- Fixed Add Device and Edit Device so they consume the centralized brand list.
- Fixed Add Income and Add Payment device selectors to use a compact,
  scrollable 300px list instead of the previous tall 72%-screen selector.

## Changed
- Removed Redmi from the supported brand list; Xiaomi represents Redmi devices.
- Supported brands are shared and alphabetically sorted across Add Device,
  Edit Device, and the MERK HP filter.
- Application version is now 2.0.14.
- Android versionCode is 34.
- iOS buildNumber is 34.

## Assets
Device artwork continues to resolve automatically from `assets/devices` by
brand filename and falls back to `default.png` when no matching asset exists.
