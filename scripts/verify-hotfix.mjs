import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const checks = [];
const assert = (condition, label) => {
  checks.push({ condition: Boolean(condition), label });
};

const pkg = json('package.json');
const app = json('app.json');
const eas = json('eas.json');
const deviceDetail = read('src/app/device-detail.tsx');
const addPayment = read('src/components/bottom-sheet/AddPaymentSheet.tsx');
const balance = read('src/app/(tabs)/balance.tsx');
const layout = read('src/app/_layout.tsx');

assert(pkg.version === '2.0.2', 'package.json version = 2.0.2');
assert(app.expo?.version === '2.0.2', 'app.json version = 2.0.2');
assert(app.expo?.android?.versionCode === 22, 'Android versionCode = 22');
assert(app.expo?.ios?.buildNumber === '22', 'iOS buildNumber = 22');
assert(eas.build?.development?.android?.buildType === 'apk', 'DEV build = APK');
assert(!('developmentClient' in (eas.build?.development ?? {})), 'DEV APK is standalone, not developmentClient');
assert(eas.build?.production?.android?.buildType === 'app-bundle', 'PUB build = AAB');
assert(deviceDetail.includes('renderTooltip='), 'Device Detail uses renderTooltip');
assert(deviceDetail.includes('autoCenterTooltip'), 'Chart tooltip auto-centering enabled');
assert(deviceDetail.includes('yAxisExtraHeight={48}'), 'Chart reserves top tooltip headroom');
assert(!deviceDetail.includes('topLabelComponent'), 'Legacy clipped topLabel tooltip removed');
assert(deviceDetail.includes('chartGranularity'), 'Long chart ranges are aggregated');
assert(addPayment.includes('isSupportedWallet'), 'Payment blocks unknown e-wallet values');
assert(addPayment.includes('walletValue === "-"'), 'Payment blocks devices without e-wallet');
assert(balance.includes('summaryPeriod'), 'Dashboard has current/previous month summary tabs');
assert(balance.includes('createdAt.localeCompare'), 'Recent activity uses transaction date + time ordering');
assert(layout.includes('CUSTOM_SPLASH_DURATION_MS = 3500'), 'Custom splash duration = 3.5 seconds');
assert(fs.existsSync(path.join(root, 'supabase/migrations/20260823020000_014_functional_consistency_hotfix.sql')), 'v2.0.1 cumulative migration exists');
assert(fs.existsSync(path.join(root, 'supabase/migrations/20260823103000_015_stability_ux_hardening.sql')), 'v2.0.2 migration exists');

const failed = checks.filter((check) => !check.condition);
for (const check of checks) {
  console.log(`${check.condition ? 'PASS' : 'FAIL'}  ${check.label}`);
}

if (failed.length) {
  console.error(`\n${failed.length} verification check(s) failed.`);
  process.exit(1);
}

console.log(`\nAll ${checks.length} SnackManager v2.0.2 static hotfix checks passed.`);
