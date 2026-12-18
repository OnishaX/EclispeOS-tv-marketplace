# EclispeOS-tv-marketplace
Official Marketplace repo for EclipseOS (TV)

## Eclipse 1.6.5.1

Music updated. Update the launcher first, then refresh the catalog.

## Eclipse 1.6.5

Music updated. Update the launcher first, then refresh the catalog.

## Eclipse 1.6.4

Update the Eclipse 1.6.4 launcher first, then refresh this catalog and update your apps.

## Eclipse 1.6.3

Update the [Eclipse 1.6.3 launcher](https://github.com/OnishaX/Eclipse-TV/releases/tag/v1.6.3)
first, then refresh this catalog and update Settings, Marketplace and the four USB
browsers. Back no longer returns Home from their top level; use the Home button.
The other apps are unchanged.

## Eclipse 1.6.2

Update the [Eclipse 1.6.2 launcher](https://github.com/OnishaX/Eclipse-TV/releases/tag/v1.6.2)
first, then refresh this catalog and update Settings and Marketplace (version codes 4 and 8).
They now declare visibility of the launcher package, fixing "Unknown authority" and
"matching signatures" errors on Android 11+. The other apps are unchanged.

## Eclipse 1.6

Update the [Eclipse launcher](https://github.com/OnishaX/Eclipse-TV/releases/tag/v1.6)
first, then refresh this catalog and update installed apps. The six companion apps
and four USB browser APKs are version 1.6. Music, Movies, Shows and Marketplace
support current-app Mic / Search. The matching keyboard is bundled in the
launcher and also available as a release download.

## Catalog and artwork

`repository-v2.json` is the active non-APK bundle/plugin catalog. Each entry identifies a runtime
`bundles/<id>/manifest.json`; its optional `version` enables official in-place
updates without resetting tile preferences. The obsolete `repository.json` and
old-ID/APK-replaced bundle folders have been removed.

### Android APK catalog (Eclipse 1.5.6 / host version 15)

Launchers merge `repository-v3.json` with the non-APK catalog at the same
40-character Git revision. The schema-2 overlay contains six standalone apps and
four USB storage-browser slots. Each APK lives alongside its listing manifest and icon:

```text
apks/<id>/
  app.apk
  manifest.json
  icon0.png
  marketplace/marketplace-manifest.json
```

`repository-v3.json` records each APK's package, version, byte size and SHA-256.
The `app.apk` file is identical to its corresponding GitHub Release asset.
Use these folders for standalone apps and USB inputs. Only active non-APK features
remain under `bundles/`, including compatibility profiles published by the profiler.

Hardware inputs (HDMI, Composite, Component, Antenna, Cable, Satellite and mapped
device inputs) are built into Eclipse again. Updated launchers supply their
listings locally, preserve existing tile keys and mappings, and zoom the input's
tile fullscreen without launching an APK. They are no longer advertised in the
APK catalog or produced by the APK publisher. Existing hardware APK folders and
release assets are retained for pinned older catalogs; no installed APK is removed.
USB remains a standalone browser with its existing storage permissions.

APK binaries are also retained as **GitHub Release assets**. Existing installers
continue downloading those assets, so this layout change needs no launcher update. Each
overlay entry declares an allowlisted `packageName`, numeric `versionCode`,
`minimumHostVersionCode`, official release `url`, exact byte `size` and `sha256`.
The launcher streams bounded HTTPS downloads, validates size and SHA-256, then
checks the APK package, version and certificate against its own signing key.
The Marketplace APK uses the launcher's protected Android
installation/uninstallation broker and normal system confirmation screens.
APK operations require a signed-in Eclipse profile and affect every Eclipse
profile on that Android user. Cancelling leaves the installed package unchanged.
APK removal does not delete launcher-owned mappings or credentials; Android
may delete the removed app's own data. Old bundle fallbacks are not retired yet.
Plugins and apps without APK replacements retain their bundle install behavior.
After upgrading Eclipse, use **Refresh catalog** if an older cached revision remains.

### Discovery pages (Eclipse 1.5.7 / host version 16)

Marketplace offers **New** and **Suggested** artwork shelves alongside the complete
Apps, Inputs, Plugins and Compatibility lists. From Eclipse 1.5.8 / Marketplace 0.3.1,
apps and inputs use 16:9 cards and plugins use squares. Compatibility profiles have
their own category and dated New shelf, never mixing with ordinary plugins or
Suggested. Only the installed Marketplace APK appears in the launcher; there is
no built-in Marketplace tile fallback. The launcher's catalog and installer services
are retained.
Optional listing `color` (`#RRGGBB`) is the original
first manifest colour; `updatedAt` is the publication/update time in positive Unix
milliseconds. New includes dated listings from the last 30 days, newest first.
Missing or future dates never make an item appear new. Suggested uses curated apps,
first-slot inputs and featured library plugins, not usage tracking.

The APK publisher preserves dates, release URLs and minimum host versions for unchanged
APK bytes. It backfills older APK dates from their actual GitHub Release publication
using the authenticated `gh` CLI. Changed APKs get a new publication date, release URL
and minimum host version. Include a truthful `updatedAt` when publishing a non-APK
bundle update to surface it in New. Shelf metadata is optional and compatible with
older catalog readers.

### Remaining bundles

The 32 obsolete bundle folders are retired rather than kept for older clients.
The eight remaining folders are still used by the current launcher: AirPlay,
Google Cast, Jellyfin, Navidrome and four TV compatibility profiles.
`repository-v2.json` lists only these eight features; none duplicate APK entries.
The publishing tools do not recreate retired bundles. This removes marketplace
copies, not the launcher's separately packaged built-in fallback code.

### Publishing APKs

Build the signed launcher, six companion modules and `:input-app:assembleRelease`,
then prepare assets and metadata with Node.js, ImageMagick and Android build tools:

```sh
node tools/publish-apk-catalog.mjs /path/to/Eclipse RELEASE_TAG /path/to/assets /path/to/build-tools/aapt2
gh release create RELEASE_TAG /path/to/assets/*.apk --repo OnishaX/EclispeOS-tv-marketplace
```

Upload and verify all assets **before** committing the generated APK catalog.
Never replace a release asset referenced by a published catalog; publish a new
tag and update its checksums instead. The extra launcher APK is a manual host
update, never an uninstallable marketplace entry. The publisher checks all ten
APK identities/signatures and the overlay's exact 32 KiB limit. It also writes
each `app.apk` beside its manifest and enforces GitHub's 100 MiB per-file limit.

Eclipse 1.1 resolves the catalog revision through GitHub's small
`git/ref/heads/main` response, not full commit details and file patches.
Large artwork/source commits can exceed older launchers' commit-response
limit and produce "A bundle file is too large" during refresh; update the
Eclipse host APK rather than increasing runtime asset limits. Catalogs remain
limited to 32 KiB and downloads stay pinned to the resolved commit.

Runtime artwork is transparent PNG, at most 512 x 512 pixels and 256 KiB.
Manifests are at most 32 KiB. Original supplied artwork is kept as `artwork.svg`.
The separate `marketplace/marketplace-manifest.json` contains listing details;
runtime installation does not download the marketplace directory.
The profiler generates a `capabilityReport` from the merged, current-firmware
facts and preserves other listing metadata. Eclipse displays the report by
category in the profiler's format, including unknowns and verification caveats.
Optional hand-authored `capabilitySections` (`title` and `items`) and older
`capabilities` arrays remain supported when no generated report is present.
Keep listing descriptions consistent with their runtime compatibility profile.

## Icons

`icons/index.json` lists icon IDs in `apps`, `devices`, `inputs` and `generic`.
Each `icons/<category>/<id>/manifest.json` defines its `title`, relative SVG
`icon` path, named `colours` and associated Android `packages`. Colours and
packages may be empty for unbranded icons. Keep the index in sync when adding
or removing icons. An icon may appear in multiple categories; its copies must
have identical manifest metadata and artwork so saved choices remain stable.
`artwork.xml` or `artwork.svg` preserves the source vector; the app downloads
`icon.svg` (maximum 256 KiB) and rasterizes it at up to 512 pixels. Supply a
finite `viewBox` and use SVG shapes, paths, groups, local clipping and gradients;
scripts, stylesheets, text, DTDs, entities and external references are unsupported.
Existing cached PNG icons remain available offline, but older Eclipse APKs must
be updated to refresh this reorganized catalog. The icon picker reads manifests
at a pinned Marketplace revision. Downloaded Marketplace manifests and icons
are cached for 30 minutes; selected icons and their metadata are also retained
for offline tiles. Refresh catalog in Marketplace app settings clears the
download cache before fetching again.

Regenerate the supplied app/input/plugin artwork with Node.js and ImageMagick:

```sh
node tools/update-icons.mjs /path/to/Logos /path/to/Eclipse /path/to/compatibility-profiler.svg
node tools/sync-native-bundles.mjs /path/to/Eclipse
```

The converter preserves aspect ratios and bumps active bundle artwork versions only
when their image changes. APK-backed app/input artwork is updated in the Android
sources and published through the APK tool, not recreated as a bundle.
Installing a non-APK listing cannot upgrade the Eclipse host APK.
The APK catalog offers Cassette, VHS and Vinyl apps, four slots
per input type except VHS/CD/DVD/Blu-ray (one each). USB APKs own their browser
and lock slots to explicitly assigned physical ports through the launcher's
read-only topology bridge. USB files open in an installed compatible player
or viewer.

Uninstalled plugins are offered only in Marketplace. Settings lists connection
plugins only after installation; media-app listing manifests do not advertise
optional plugins.

Music offers per-user List/five-column Grid choices for Artists, Albums and Playlists;
Songs stay in a list. Open collections use a left artwork/information pane and
a right track list, with parent-only Back navigation. Artists use plural credits
so shared tracks appear under each contributor. Select an artist to browse
their albums, then an album to open its full track list; Back restores each
parent selection. Album details use square artwork, and artist images are
circular in lists, grids and details, using the artist's own primary image or
an artist placeholder, never an album-cover substitute. Album, movie and TV-show artwork matches
the app tiles' rounded corners. Shows offers a list or five-column portrait-poster
grid; opening a show retains its episode list and parent selection. Movies offers
independent list/grid choices for Movies, Genres and Collections. These view
settings are per user; Shows defaults to Grid and Movies to List.
Album track lists show track numbers and per-song contributing artists;
Songs and playlist rows retain their icons and artist/album subtitles.

Playing Music supplies artist-image live thumbnails with Ken Burns motion and
crossfading photographs, falling back to album artwork. The same timeline
continues into the app's 25%-opacity backdrop behind its focus glow. Artwork
fades in on playback start and crossfades over one second when it changes,
keeping the previous image visible during buffering and image loading. Home's Live
Thumbnail switch is independent of the app backdrop. Images are bounded and
public artwork hosts never receive media-server credentials.
All three media apps smoothly scroll lists and grids. After five idle seconds
with playback controls focused, the UI and clock fade away until remote or touch
input, leaving the backdrop visible. Browsing does not auto-hide.
Music only hides during active playback: pausing, stopping or loading the next
track immediately restores its UI and clock. The first remote press or touch
gesture that wakes Music is consumed, including its release and held repeats.
The footer title/artist is a Queue tab. Open it to see the current track at the
top and Up next below; scroll up for previously played entries in the current
in-memory queue. Selecting an entry preserves its existing queue/shuffle order,
and Back restores the previous browser page and selection.
Playback controls are one Left/Select/Right row for Previous/Play/Next; Music
also has a grouped Shuffle/Favourite/Repeat row. Side presses move the focus
glow temporarily, returning it to the centre on release.
Media apps synchronize their Home handoffs with presented UI frames, fade their
interfaces over the continuous backdrop and defer tile rebuilding until the
return animation finishes. The fullscreen video player and decoder handoff
remain unchanged.
Music includes an icon-only heart between Shuffle and Repeat, cycling unset,
favourite and dislike. Ratings are local to Eclipse, per song and user; they
do not alter server ratings or automatically skip tracks.

## Model compatibility

Official TV plugins match Android model, product and SDK exactly and install
automatically on matching Eclipse devices, unless explicitly removed.
`compatibility.capabilities` stores `display`, `sound`, `os`, `remote`, `buffers`,
`verification` and `recommendations`. Firmware-dependent facts are scoped with
`os.firmwareBuild`; optional `firmwareProfiles` preserves earlier snapshots.
Plugins select whitelisted native backends, never arbitrary shell commands.

The JVC G24 profile records tested firmware and the distinction between panel
support and actual compositor output: 4K buffers were composed into a 1080p
graphics target at about 19 fps. Its recommended UI buffers are therefore
1080p SDR. Dolby Vision/HDR10/HLG panel support does not establish HDR UI
support. Audio-policy declarations are not playback guarantees for connected
receivers; unknown decoder, channel and scaler limits remain unknown.

## Compatibility Profiler

**Compatibility Profiler**, by **Eclipse**, uses Settings' Graphite colour
(`#4A505C`) and the supplied profiler icon. Install it through Marketplace,
authorize Eclipse's existing local ADB connection, and scan/review Display,
Sound, OS, Remote and Buffers. All probes are read-only and command-allowlisted.
Use D-pad directions to navigate both panes, Select to activate a row, and
Back to close a dialog or return to its parent report page. Root pages have no
Back button and stay in the app; use Home to return to the dashboard.
Display modes and codec limits are labelled as advertised; measured UI cadence
is reported only when the profiler's own surface exposes usable timing.

Contribute uses locally generated QR codes and GitHub Device Flow. The public
OAuth Client ID is configuration, not a secret; Device Flow must be enabled.
The token stays in RAM and is cleared on cancellation, sign-out or app exit.
No report is published until the user separately chooses **Create public pull
request**. This creates a fork if needed, a compatibility branch and a PR,
never a direct change to main. Retrying the same report reuses its branch/PR.
Reports exclude raw dumps, serials, network addresses, SSIDs and credentials.
Model, firmware and capability facts will be public in the proposed PR.

Review contributions before merging: API-reported codec limits, connected-route
audio formats, physical panel HDR and key presence do not prove simultaneous
decode, bitstream playback, HDR UI output or remote event delivery. Existing
same-firmware verified recommendations survive new scans.
