import { readFileSync, writeFileSync, mkdirSync, existsSync, cpSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { vectorSvg } from './vector-svg.mjs';

const android = process.argv[2];
if (!android) throw new Error('Usage: node tools/sync-native-bundles.mjs <Android project>');
const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const main = resolve(android, 'app/src/main');
const entries = [
  ['eclipse-plugin-connection-jellyfin', 'Connect Eclipse media apps to a Jellyfin server.'],
  ['eclipse-plugin-connection-navidrome', 'Connect Eclipse Music to a Navidrome/Subsonic server.'],
];
const json = path => JSON.parse(readFileSync(path, 'utf8'));
const saveJson = (path, data) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
};
for (const [id, description] of entries) {
  const source = resolve(main, 'assets/bundles', id);
  const target = resolve(repo, 'bundles', id);
  mkdirSync(target, { recursive: true });
  const manifest = json(resolve(source, 'manifest.json'));
  const svg = resolve(target, 'artwork.svg');
  if (!existsSync(svg)) {
    const declared = resolve(source, manifest.icons[0].path);
    let vector = existsSync(declared) ? declared : resolve(main, manifest.icons[0].path);
    let xml = readFileSync(vector, 'utf8');
    const alias = xml.match(/android:drawable="@drawable\/([a-z0-9_]+)"/)?.[1];
    if (alias) {
      if (!/android:inset="0dp"/.test(xml)) throw new Error('Unsupported icon inset');
      vector = resolve(main, `res/drawable/${alias}.xml`);
      xml = readFileSync(vector, 'utf8');
    }
    writeFileSync(svg, vectorSvg(xml));
  }
  execFileSync('magick', ['-background', 'none', svg, '-resize', '512x512', '-gravity', 'center',
    '-extent', '512x512', '-strip', `PNG32:${resolve(target, 'icon0.png')}`]);
  manifest.icons[0].path = 'icon0.png';
  manifest.minimumHostVersionCode = 2;
  saveJson(resolve(target, 'manifest.json'), manifest);
  saveJson(resolve(target, 'marketplace/marketplace-manifest.json'), {
    schemaVersion: 1, description,
    features: ['Native Eclipse integration', 'Requires Eclipse host version 2 or later'],
  });
  if (existsSync(resolve(source, 'src'))) cpSync(resolve(source, 'src'), resolve(target, 'src'), {
    recursive: true, filter: path => !path.endsWith('.DS_Store'),
  });
}
const path = resolve(repo, 'repository-v2.json');
const catalog = json(path);
for (const [id] of entries) {
  const manifest = json(resolve(repo, 'bundles', id, 'manifest.json'));
  if (!catalog.bundles.some(entry => entry.id === id)) catalog.bundles.push({
    id, title: manifest.title, type: manifest.type, featured: true,
  });
}
for (const entry of catalog.bundles) {
  entry.version = json(resolve(repo, 'bundles', entry.id, 'manifest.json')).version;
}
saveJson(path, catalog);
