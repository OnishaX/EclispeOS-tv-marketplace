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
  ['eclipse-app-music', 'Browse every credited artist, albums and playlists in lists or five-column grids, with circular artist images, live artwork and native music playback.'],
  ['eclipse-app-movies', 'Browse Movies, Genres and Collections in lists or five-column grids and play videos with the built-in Eclipse player.'],
  ['eclipse-app-tv-shows', 'Browse shows in a list or five-column poster grid and open their episode lists.'],
  ['eclipse-plugin-connection-jellyfin', 'Connect Eclipse media apps to a Jellyfin server.'],
  ['eclipse-plugin-connection-navidrome', 'Connect Eclipse Music to a Navidrome/Subsonic server.'],
  ['eclipse-app-compatibility-profiler', 'Review hardware and firmware capabilities and propose a model compatibility plugin through GitHub.'],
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
    features: id.endsWith('compatibility-profiler') ?
      ['Read-only local ADB scan', 'Review display, sound, OS, remote and buffer facts',
        'QR GitHub Device Flow sign-in', 'Explicitly create a public pull request; never push to main',
        'No raw dumps, network addresses, serial numbers or credentials in reports'] :
      id === 'eclipse-app-music' ?
        ['Independent Artists, Albums and Playlists list/five-column grid settings', 'Songs always use a list',
          'Circular artist-primary portraits in grids, lists and details; never album-cover substitutes',
          'Collaborations appear under every credited artist', 'Browse artists, then their albums, then songs',
          'Square album artwork beside its tracks',
          'Album-only track numbers and per-song contributing artist credits',
          'Artist-image live thumbnails with Ken Burns slideshows and album-art fallback',
          'Playback artwork fades in and crossfades without clearing during buffering',
          'Smooth list/grid scrolling and five-second playback-control UI auto-hide',
          'Icon-only Favourite/Dislike/Unset heart, saved per song and Eclipse user',
          'Grouped Left/Select/Right playback and Shuffle/Favourite/Repeat controls',
          'Wake-only first input; paused, stopped and loading music never hides the UI',
          'Now-playing Queue tab with current, up-next and previously played queue entries',
          'Frame-synchronized Home transitions with a continuous artwork backdrop',
          'Synchronized artwork backdrop at 25% opacity', 'Background playback, shuffle and repeat',
          'Requires Eclipse host version 2 or later'] :
      id === 'eclipse-app-movies' ?
        ['Independent per-user list or grid layouts', 'Native Eclipse integration', 'Requires Eclipse host version 2 or later'] :
      id === 'eclipse-app-tv-shows' ?
        ['Per-user list or grid layout; episodes remain a list', 'Native Eclipse integration', 'Requires Eclipse host version 2 or later'] :
      ['Native Eclipse integration', 'Requires Eclipse host version 2 or later'],
  });
  if (existsSync(resolve(source, 'src'))) cpSync(resolve(source, 'src'), resolve(target, 'src'), {
    recursive: true, filter: path => !path.endsWith('.DS_Store'),
  });
}
const compatibility = json(resolve(repo, 'bundles/eclipse-plugin-compatibility-tv-jvc-g24/manifest.json'));
const legacyPath = resolve(repo, 'bundles/eclipse-tv-jvc-g24/manifest.json');
const legacy = json(legacyPath);
legacy.compatibility = compatibility.compatibility;
legacy.version = compatibility.version;
saveJson(legacyPath, legacy);
for (const catalogName of ['repository-v2.json', 'repository.json']) {
  const path = resolve(repo, catalogName);
  const catalog = json(path);
  if (catalogName === 'repository-v2.json') {
    for (const [id] of entries) {
      const manifest = json(resolve(repo, 'bundles', id, 'manifest.json'));
      if (!catalog.bundles.some(entry => entry.id === id)) catalog.bundles.push({
        id, title: manifest.title, type: manifest.type, featured: true,
      });
    }
  }
  for (const entry of catalog.bundles) {
    entry.version = json(resolve(repo, 'bundles', entry.id, 'manifest.json')).version;
  }
  saveJson(path, catalog);
}
