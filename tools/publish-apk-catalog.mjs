import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { vectorSvg } from './vector-svg.mjs';

const [android, tag, output, aapt] = process.argv.slice(2);
if (!android || !/^[A-Za-z0-9._-]+$/.test(tag ?? '') || !output || !aapt) {
  throw new Error('Usage: node tools/publish-apk-catalog.mjs <Android project> <release tag> <asset output> <aapt2>');
}
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const main = resolve(android, 'app/src/main');
const signer = resolve(dirname(aapt), 'apksigner');
const certificate = apk => {
  const result = execFileSync(signer, ['verify', '--print-certs', apk], { encoding: 'utf8' });
  const value = result.match(/^Signer #1 certificate SHA-256 digest: ([0-9a-f]{64})$/m)?.[1];
  if (!value) throw new Error(`Missing APK signing certificate: ${apk}`);
  return value;
};
const hostApk = resolve(android, 'app/build/outputs/apk/release/app-release.apk');
const hostCertificate = certificate(hostApk);
const host = execFileSync(aapt, ['dump', 'badging', hostApk], { encoding: 'utf8' })
  .match(/^package: name='com\.example\.eclipse' versionCode='(\d+)'/m);
if (!host || Number(host[1]) < 15) throw new Error('Build Eclipse host version 15 or later first.');
const hostVersion = Number(host[1]);
mkdirSync(output, { recursive: true });
copyFileSync(hostApk, resolve(output, `eclipse-launcher-v${hostVersion}.apk`));
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const previous = existsSync(resolve(repo, 'repository-v3.json'))
  ? new Map(json(resolve(repo, 'repository-v3.json')).bundles.map(entry => [entry.id, entry])) : new Map();
const releaseDates = new Map();
const publishedAt = url => {
  const release = new URL(url).pathname.split('/')[5];
  if (!release || !/^[A-Za-z0-9._-]+$/.test(release)) throw new Error(`Invalid previous APK release: ${url}`);
  if (!releaseDates.has(release)) {
    const date = Date.parse(execFileSync('gh', ['api',
      `repos/OnishaX/EclispeOS-tv-marketplace/releases/tags/${release}`, '--jq', '.published_at'], { encoding: 'utf8' }).trim());
    if (!Number.isFinite(date) || date <= 0) throw new Error(`Missing publication date for ${release}`);
    releaseDates.set(release, date);
  }
  return releaseDates.get(release);
};
const firstExisting = paths => paths.find(existsSync);
const save = (path, data) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
};
const entries = [
  ['settings', 'Settings'], ['marketplace', 'Marketplace'], ['music', 'Music'],
  ['shows', 'Shows', 'tv-shows'], ['movies', 'Movies'], ['profiler', 'Compatibility profiler', 'compatibility-profiler'],
].map(([module, title, slug = module]) => ({
  module: `${module}-app`, id: `eclipse-app-${slug}`, title, type: 'app',
  apk: `${module}-app/build/outputs/apk/release/${module}-app-release.apk`,
}));
const types = {
  hdmi: 'HDMI', composite: 'Composite', component: 'Component', antenna: 'Antenna',
  cable: 'Cable', satellite: 'Satellite', usb: 'USB', cassette: 'Cassette', vinyl: 'Vinyl',
  vhs: 'VHS', cd: 'CD', dvd: 'DVD', bluray: 'Blu-ray',
};
for (const [type, title] of Object.entries(types)) {
  const count = ['vhs', 'cd', 'dvd', 'bluray'].includes(type) ? 1 : 4;
  for (let number = 1; number <= count; number++) {
    const bare = ['composite', 'antenna', 'cable', 'satellite', 'cassette', 'vinyl', 'vhs', 'cd', 'dvd', 'bluray'].includes(type);
    const first = `eclipse-input-${type}${bare ? '' : '-1'}`;
    entries.push({
      id: `eclipse-input-${type}${number === 1 && bare ? '' : `-${number}`}`,
      title: count === 1 ? title : `${title} ${number}`, type: 'input', first,
      key: `${type}${number === 1 && bare ? '' : number}`, handler: type === 'hdmi' ? 'hdmi' : `${type}${number === 1 && bare ? '' : number}`,
      icon: type === 'usb' ? 'ic_input_usb' : `ic_${type}`, live: type !== 'usb',
      apk: `input-app/build/outputs/apk/${type}${number}/release/input-app-${type}${number}-release.apk`,
      packageName: `com.example.eclipse.input.${type}${number}`,
    });
  }
}
const catalog = [];
for (const entry of entries) {
  const apk = resolve(android, entry.apk);
  if (certificate(apk) !== hostCertificate) throw new Error(`APK signing key does not match Eclipse: ${apk}`);
  const badging = execFileSync(aapt, ['dump', 'badging', apk], { encoding: 'utf8' });
  const pkg = badging.match(/^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/m);
  if (!pkg || (entry.packageName && pkg[1] !== entry.packageName)) throw new Error(`Unexpected APK identity: ${apk}`);
  const [, packageName, code, version] = pkg;
  const expected = entry.packageName ?? `com.example.eclipse.${entry.module.replace('-app', '')}`;
  if (packageName !== expected) throw new Error(`APK package mismatch: ${apk}`);
  const bytes = readFileSync(apk);
  if (bytes.length > 100 * 1024 * 1024) throw new Error(`APK exceeds GitHub's 100 MiB repository file limit: ${apk}`);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  const prior = previous.get(entry.id);
  const unchanged = prior?.apk.sha256 === sha256;
  const minimumHostVersionCode = unchanged ? prior.apk.minimumHostVersionCode : hostVersion;
  const updatedAt = unchanged ? prior.updatedAt ?? publishedAt(prior.apk.url) : Date.now();
  const url = unchanged ? prior.apk.url
    : `https://github.com/OnishaX/EclispeOS-tv-marketplace/releases/download/${tag}/${packageName}-v${code}.apk`;
  const filename = `${packageName}-v${code}.apk`;
  mkdirSync(output, { recursive: true });
  copyFileSync(apk, resolve(output, filename));
  const target = resolve(repo, 'apks', entry.id);
  const sourceManifest = firstExisting([
    resolve(main, 'assets/bundles', entry.id, 'manifest.json'),
    resolve(target, 'manifest.json'),
    ...(entry.first ? [resolve(main, 'assets/bundles', entry.first, 'manifest.json'),
      resolve(repo, 'apks', entry.first, 'manifest.json')] : []),
  ]);
  const manifest = sourceManifest ? json(sourceManifest) : {
    schemaVersion: 1, developer: 'Eclipse', type: 'input',
    entryPoint: { handler: entry.handler }, icons: [{ iconName: entry.title, path: `res/drawable/${entry.icon}.xml` }],
    colours: [{ colourName: 'Graphite', hex: '#4A505C' }],
    customisation: { title: true, colour: true },
    capabilities: { liveThumbnail: entry.live, nowPlaying: false }, settings: [],
  };
  const iconPath = manifest.icons[0].path;
  const sourceIcon = firstExisting([
    ...(sourceManifest ? [resolve(dirname(sourceManifest), iconPath)] : []),
    resolve(main, iconPath),
    ...(entry.first ? [resolve(main, 'assets/bundles', entry.first, iconPath)] : []),
  ]);
  if (!sourceIcon) throw new Error(`Missing original icon for ${entry.id}: ${iconPath}`);
  mkdirSync(target, { recursive: true });
  copyFileSync(apk, resolve(target, 'app.apk'));
  if (sourceIcon.endsWith('.png')) {
    if (sourceIcon !== resolve(target, 'icon0.png')) copyFileSync(sourceIcon, resolve(target, 'icon0.png'));
  } else {
    let xml = readFileSync(sourceIcon, 'utf8');
    const alias = xml.match(/android:drawable="@drawable\/([a-z0-9_]+)"/)?.[1];
    if (alias) xml = readFileSync(resolve(main, `res/drawable/${alias}.xml`), 'utf8');
    const svg = resolve(target, 'artwork.svg');
    writeFileSync(svg, vectorSvg(xml));
    execFileSync('magick', ['-background', 'none', svg, '-resize', '512x512', '-gravity', 'center',
      '-extent', '512x512', '-strip', `PNG32:${resolve(target, 'icon0.png')}`]);
  }
  manifest.id = entry.id;
  manifest.title = entry.title;
  manifest.type = entry.type;
  manifest.version = version;
  manifest.minimumHostVersionCode = minimumHostVersionCode;
  manifest.icons[0].path = 'icon0.png';
  if (entry.handler) manifest.entryPoint.handler = entry.handler;
  save(resolve(target, 'manifest.json'), manifest);
  const detailsPath = resolve(target, 'marketplace/marketplace-manifest.json');
  const details = existsSync(detailsPath) ? json(detailsPath) : { schemaVersion: 1,
    description: entry.type === 'input' ? `Install ${entry.title} as its own Eclipse input app.` : `The standalone Eclipse ${entry.title} app.` };
  const apkNotice = 'Android APK; installation and removal affect all Eclipse profiles.';
  details.features = [...(details.features ?? []).filter(feature => feature !== apkNotice).slice(0, 7), apkNotice];
  save(resolve(target, 'marketplace/marketplace-manifest.json'), details);
  catalog.push({ id: entry.id, title: entry.title, type: entry.type,
    featured: entry.type === 'app' || entry.id === 'eclipse-input-hdmi-1', version,
    color: manifest.colours[0].hex, updatedAt,
    apk: { packageName, versionCode: Number(code), minimumHostVersionCode,
      url,
      sha256, size: bytes.length } });
}
if (catalog.length !== 46 || new Set(catalog.map(it => it.apk.packageName)).size !== 46) throw new Error('Expected 46 unique APKs.');
const text = JSON.stringify({ schemaVersion: 2, bundles: catalog }) + '\n';
if (Buffer.byteLength(text) > 32 * 1024) throw new Error('APK catalog exceeds the launcher download limit.');
writeFileSync(resolve(repo, 'repository-v3.json'), text);
console.log(`Prepared ${catalog.length} APKs; catalog is ${Buffer.byteLength(text)} bytes. Active non-APK bundles were not changed.`);
