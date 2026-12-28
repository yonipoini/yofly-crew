#!/usr/bin/env node
/**
 * YoFly Crew — Android & iOS OTA Parity Guard
 *
 * Verifies that the latest finished `production` EAS builds on BOTH Android and iOS
 * share the exact same `runtimeVersion` as `app.json` (`expo.version`) and `channel: "production"`.
 * Exits with code 1 and prints a loud warning if either platform will NOT receive OTAs.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const appJsonPath = path.join(__dirname, '..', 'app.json');
const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
const targetRuntime = appJson?.expo?.version;

if (!targetRuntime) {
  console.error('❌ Could not read expo.version from app.json');
  process.exit(1);
}

function getLatestFinishedBuild(platform) {
  const raw = execSync(
    `npx eas-cli build:list --platform ${platform} --status finished --limit 5 --json --non-interactive`,
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const builds = JSON.parse(raw);
  return builds.find((b) => b.channel === 'production' || b.buildProfile === 'production') || builds[0] || null;
}

console.log(`\nChecking Android & iOS OTA parity against app.json runtimeVersion "${targetRuntime}"...\n`);

let hasMismatch = false;
for (const platform of ['android', 'ios']) {
  try {
    const build = getLatestFinishedBuild(platform);
    if (!build) {
      console.error(`❌ [${platform.toUpperCase()}] No finished production store build found!`);
      hasMismatch = true;
      continue;
    }
    const rt = build.runtime?.version || build.runtimeVersion || build.appVersion || 'unknown';
    const ver = build.appBuildVersion || '?';
    const chan = build.updateChannel?.name || build.channel || build.buildProfile || 'unknown';
    const ok = rt === targetRuntime && chan === 'production';

    if (ok) {
      console.log(`✅ [${platform.toUpperCase()}] Ready for OTA — Runtime ${rt} (build/code ${ver}), channel "${chan}"`);
    } else {
      console.error(
        `🚨 [${platform.toUpperCase()}] WILL NOT RECEIVE ${targetRuntime} OTAs! Latest finished store build is Runtime "${rt}" (build/code ${ver}, channel "${chan}"). Run a fresh ${platform} production build!`
      );
      hasMismatch = true;
    }
  } catch (err) {
    console.error(`❌ [${platform.toUpperCase()}] Failed to query EAS builds: ${err.message}`);
    hasMismatch = true;
  }
}

console.log('');
if (hasMismatch) {
  console.error('⚠️  OTA PARITY CHECK FAILED: One or more platforms will NOT receive this OTA update.');
  process.exit(1);
}

console.log('✅ OTA PARITY CHECK PASSED: Both Android and iOS will receive production OTAs.');
