# YoFly Crew Workspace Rules

## Android & iOS Parity (Mandatory)
1. **Always Target Both Platforms (`--platform all`):** Every Expo EAS OTA update for `yoflycrew_antigravity` MUST target `--branch production --platform all` so both Android and iOS receive updates together.
2. **Always Match Android & iOS Version + Build Numbers:** Whenever building a new store release, keep `expo.version`, `expo.ios.buildNumber`, and `expo.android.versionCode` matched on the exact same version and build number across both platforms, and use `--auto-submit` for automatic store upload.
3. **Always Verify Runtime Parity Before/After OTA:** Run `npm run ota:check` (`node scripts/check-ota-parity.js`) when publishing OTA updates. If either Android or iOS's latest finished production store build has a different `runtimeVersion` than `app.json` (or wrong channel), **immediately flag the user** that the lagging platform will NOT receive the OTA and needs a fresh store build.
3. **No Native-Module OTA Crashes:** Never introduce top-level imports of native modules that are not compiled into the live store binaries (e.g., guard optional modules safely before publishing OTAs).
4. **No Automatic Version Upgrades:** Do NOT modify `expo.version` in `app.json` or `package.json` unless explicitly requested.
5. **Strict Airline Email Enforcement:** Never weaken airline work-email verification; personal domains (`@gmail.com`, etc.) must stay blocked client-side and server-side.
6. **Platform-Specific Store Notes:** Never mention iOS/Apple in Google Play (Android) release notes, and never mention Android/Google Play in App Store (iOS) release notes.
