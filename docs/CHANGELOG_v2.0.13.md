# SnackHub v2.0.13

## Changed
- Removed Advan, Apple, Motorola, Nubia, and ZTE from supported device brands.
- Kept the device-brand list alphabetically sorted and shared with the device filter.
- Replaced hard-coded brand image mappings with automatic `assets/devices` discovery.
- Device images now fall back to `default.png` only when a matching brand asset is absent.
- Updated application version to 2.0.13, Android versionCode to 33, and iOS buildNumber to 33.

## Asset convention
Add a brand image using the brand name as the file name, for example:
- `poco.png`
- `itel.png`
- `asus.png`
- `iqoo.png`

No source-code change is required after adding a matching image; restart/rebundle
during development or rebuild the APK for a packaged release.
