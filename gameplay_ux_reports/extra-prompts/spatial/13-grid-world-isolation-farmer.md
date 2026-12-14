# Grid-world isolation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/13-grid-world-isolation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already gives each session its own `GridWorld` with a scoped roll-up cache and a live checksum (`dispatcher.ts:410-439`, `rollup-cache.ts:57-70`, `grid-tick.ts:247-277`), but the dashboard shows no world identity, never compares two seasons' checksums and has no isolation receipt or evidence card; only `get_grid_status` exposes a per-field `liveChecksum` with cache scope, version and bumps (`tools/registry/grid.ts:97-130`).

## What the prompt asks for

- The player can see which world and roll-up cache the current season owns, from a session chip and an open-seasons list.
- Each run gets its own world from a factory, not a module-global store; two farms can be open at once, even with the same seed.
- Rasters are keyed by seed and field so equal seeds in different worlds cannot collide.
- Mutating season A's moisture leaves season B's raster and checksum byte-identical.
- Warming a zone mean in A does not serve B's read from A's entry.
- A tick or zone commit bumps only the owning world's cache version and clears its entries.
- Dropping one world leaves the other ticking without stale or shared state.
- A season report carries an Isolation evidence card with pass, fail or unavailable rows.
- Surfaces: the season header's session chip, Records > Open seasons, the two-season Compare view, the field card's map checksum and the season report card.
- Manual gets a per-session grid status read; the AI cockpit's job view shows the world id, cache version and any bump.
- Compare shows two columns with checksums and change markers, a refresh for both, and an isolation receipt ("Season A changed; Season B unchanged", with both checksums).
- A shared-cache warning appears as an amber line if two seasons ever share a cache entry, and is never hidden.
- Before opening: "Opening a second season with the same seed creates an independent world." Closing warns that the world is disposed while checkpoints stay.
- Empty state: "One season open. Open another to compare them."
- Progression: one season, then Compare, then cache-version detail and disposal controls.
- Recovery: an unavailable world reopens from a checkpoint; a shared cache entry is marked and filed as a finding; a failed close keeps the season open; checksums changing in both seasons after one edit is a finding with both values.
- Crew belong to a season, and the compare view labels which season a work order belongs to.
- Accessibility: seasons distinguished by name, colour and short id; copyable grouped checksums; keyboard column/row navigation; reduced motion removes the column swap; "world" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Session/world identity chip | no | no | partial | `SessionView` carries seed/day/phase but no world id (`protocol.ts:572-600`); `get_grid_status` exposes cache scope/version/bumps per field (`tools/registry/grid.ts:121-125`) |
| Open a second season from Records | no | no | no | Records is an entity-id dialog only (`records-dialog.tsx:42-45`); Office tabs are fixed (`office-dialog.tsx:169-189`); sessions are listed only on the start screen (`session-list.tsx:39-59`) |
| Two seasons at once | partial | partial | partial | Sessions are a concurrent `Map` (`sessions/manager.ts:1176-1186`), but one browser session is active at a time and the header shows no world |
| Compare checksums | no | no | no | Compare draws NAV/cash lines only (`CompareScreen.tsx:122-186`); same-seed is a single label (`CompareScreen.tsx:126-130`) |
| Field card map checksum | no | partial | partial | `FieldDesk` flattens scalar record fields only (`field-desk.tsx:98-129`); `get_grid_status` returns `liveChecksum` (`tools/registry/grid.ts:99-100`) |
| Isolation receipt / shared-cache warning | no | no | no | No component reads cache scopes (`liveRollupCacheStats`, `rollup-cache.ts:229-248`) |
| Close/dispose a season | no | no | no | No checkpoint or close control anywhere in `src/_astro/src` |
| Isolation evidence card | no | no | no | `buildSeasonRecap` has no spatial section (`season-recap.ts:295-303`); the run report card renders validity rows only (`evidence-card.tsx:52-98`) |
| Per-session grid status read | partial | yes | partial | `get_grid_status` is a specialist action in More tools (`action-catalog.ts:1250-1264`), a Manual schema form (`PlayScreen.tsx:803`), and a callable AI tool (`tools/registry/grid.ts:134-256`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No world id exists to show. `GridWorld` holds a store, a roll-up cache and stats (`grid-tick.ts:301-307`); the only quasi-identity is the cache scope string `world-N` (`rollup-cache.ts:66`), which is not in `SessionView` (`protocol.ts:572-600`).
- The session list cannot support the prompt's "open seasons": rows show status, participant, day/phase, practice and resumable, but no seed prefix, checksum or cache version (`session-list.tsx:39-59`).
- The Guided header has no session chip; it shows mode, status, day/phase and rounds only (`GameScreen.tsx:751-765`).
- Compare cannot prove isolation. It has no checksum, world id or per-field rows, and its `sameSeed` label says "different seeds; comparison is descriptive only" rather than showing state separation (`CompareScreen.tsx:122-134`).
- No map checksum on any field card; array-valued observation entries such as layers are skipped (`field-desk.tsx:98-129`).
- No close/dispose or checkpoint-reopen path in the client at all; the words "checkpoint" and "snapshot" do not appear in `src/_astro/src` except the run-detail snapshot count (`RunDetail.tsx:153`).
- The isolation telemetry that exists is buried: `sessionSpatialTelemetry` (`session-commit.ts:49-59`) is serialized into operator telemetry (`dispatcher.ts:559-586`, `season/attempt.ts:615`) that no route projects.
- No shared-cache warning can fire because no surface reads `liveRollupCacheStats()` (`rollup-cache.ts:229-248`).
- No evidence rows for ownership, keys, raster, cache, dirty signalling or disposal; the recap's only "gates" are outcome and profitability (`season-recap.ts:218-231`).

## Proposed UX

- **Session chip in the Guided header.** Beside day/phase: a small `⌂`-style glyph, the season name, the world id in short form (`w-3f2a`) and a monospace checksum prefix (`4c1e…`). Seed text appears only when seed visibility allows it. Click opens a **Session sheet**: world id, cache scope, version, bumps, last tick, checksum and a Copy button.
- **Records > Open seasons.** A new Office tab listing each season as a row: name, seed (masked if hidden), world id, checksum prefix, cache version, last tick and status. Primary button "Open another season"; secondary "Compare checksums". Empty state: "One season open. Open another to compare them."
- **Open-second-season dialog.** Seed and field inputs, one plain sentence - "Same seed, separate world: an edit in one never changes the other's map or checksum." - and a confirm. This is the only commitment in the flow.
- **Isolation strip in Compare.** Two aligned columns (A and B) with checksum, cache version, last tick and world id. A changed marker appears only in the edited column; a read-only badge and "Refresh both" are always visible. No combined rank.
- **Isolation receipt in the journal.** After an edit: "Season A changed; Season B unchanged. A 4c1e…, B 9a02…", with both checksums copyable.
- **Shared-cache warning.** If two scopes ever collide, an amber line with an icon and words - "Two seasons share a cache entry; do not mutate until reviewed" - plus a "Report" action that pins a finding.
- **Close a season.** A confirm that names the checkpoints kept: "Close Season A? Its world is disposed; checkpoints remain." If the close fails, the season stays open with the error.
- **Isolation evidence card** in the season report: ownership, key isolation, raster independence, cache independence, dirty signalling and disposal, each pass / fail / unavailable with one evidence line and a copyable value.

Primary flow: header chip → Session sheet → Open seasons → open a same-seed season → Compare strip → edit one field → journal receipt → close one season → the other keeps ticking.

## Data and server needs

- Give `GridWorld` a stable `worldId` (created once in `createGridWorld`, `grid-tick.ts:310-318`) and project it with `rollupCache.scope/version/bumps`.
- Extend `SessionView` (`protocol.ts:572-600`) or add a `spatial` block to `TurnContext` (`protocol.ts:1191-1219`) carrying world id, checksum, cache stats and last Night close.
- Add `GET /api/sessions/:sessionId/spatial` (or extend the sessions detail route) backed by `sessionSpatialTelemetry` (`session-commit.ts:49-59`) and `liveRollupCacheStats` (`rollup-cache.ts:229-248`).
- Extend `CompareView` (`protocol.ts:338-360`) with per-side world id, checksum and cache version; the compare service already receives both run refs.
- Add a close/dispose session route that lists retained checkpoints; the run store already tracks checkpoint watermarks (`session-commit.ts:62-75`).
- Add an isolation section to `RunReportView` (`protocol.ts:262-268`) or `SeasonReportView` (`protocol.ts:374-381`).
- Keep checksums and world ids in the redacted payload; they are not seeds. Seed display stays behind `seedVisible` (`protocol.ts:585-586`) and the settings toggle (`SettingsScreen.tsx:125-127`).

## Accessibility

- Seasons are distinguished by name, a colour token and a short id, never colour alone - mirroring the market-depth stale pattern (`market-depth.tsx:518`).
- Checksums are copyable, shown in grouped characters and wrapped visually but copied whole.
- Keyboard: arrow keys move between columns and rows of the Compare strip; the Session sheet traps focus (`useFocusTrap`, `records-dialog.tsx:16`) and returns it to the chip on close.
- Reduced motion: the new season column appears instantly with no swap animation (`global.css:215-227`).
- "World" is explained on first use as "this season's map data", and enters the glossary (`glossary.ts:18`).

## Player mental model and learnability

- **Prerequisites:** the student knows two saves can exist at once and that a seed is a starting condition, not an identity.
- **Likely misconception:** "The same seed means one shared farm." The Compare strip shows two worlds with equal starting conditions but separate checksums.
- **First success:** editing one season and watching only its checksum change.
- **Teaching order:** session chip → open a second season → compare → edit one → close one.
- **Safe practice:** comparing is read-only, and closing a season keeps its checkpoints.

## Usability risks

- **The player edits the wrong season** - prevention: the active season is named and highlighted in the header and the Compare strip; recovery: restore a checkpoint.
- **Trust risk: both checksums change after one edit** - prevention: both columns refresh together and carry a timestamp; recovery: file a finding with both values.
- **A shared cache leak looks like normal behaviour** - prevention: scope and version are visible and a collision raises the amber warning; recovery: restart the season from a checkpoint.
- **Disposal loses a season** - prevention: the confirmation names the checkpoints retained; recovery: reopen from a checkpoint.

## Emotional experience and pacing

- **Before:** curiosity - what would the same seed do differently?
- **During:** careful attention to which season is active, with a quiet screen at the moment of editing.
- **After:** trust that the seasons cannot bleed into each other.
- **Peak and ending:** the Compare strip showing one changed and one untouched column is the peak; the ending is a clean close with a checkpoint note. Remove the fear of cross-contamination.

## Juice and feedback moments

- **Second season opens** (level 1): a new column settles in with a 120ms fade; reduced motion: instant; sound: none.
- **Isolation confirmed** (level 2): a "separate" stamp appears between the columns once the checksums differ as expected; reduced motion: static stamp; sound: a soft click, opt-in.
- **Season closed** (level 2): the column folds into a checkpoint note; reduced motion: instant; sound: one low tone, opt-in.

## Open questions

- Do students need multiple concurrent seasons, or is this an operator-only power feature?
- Should Compare be the primary isolation surface, or the Session sheet?
- How do we surface a shared-cache leak without alarming a player who cannot act on it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each open season has its own world and cache, shown with a world id in the header and the Session sheet.
- [ ] Editing one season never changes another season's checksum.
- [ ] Equal seeds in two seasons do not collide, and the Compare view shows both checksums.
- [ ] Closing one season leaves the other running, and checkpoints remain.
- [ ] A shared cache entry or a cross-season checksum change is visible and reportable.
- [ ] The Compare view states what is read-only.
- [ ] Isolation evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- World creation and disposal, raster keys and the roll-up cache are engine-owned (`grid-tick.ts:301-343`, `rollup-cache.ts:36-70`).
- The cache key and versioning are engine-owned; the UI only displays their statistics.
- If a session's world is gone, the UI shows unavailable and offers its checkpoint.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - No world id exists to show. `GridWorld` holds a store, a roll-up cache and stats (`grid-tick.ts:301-307`); the only quasi-identity is the cache scope string `world-N` (`rollup-cache.ts:66`), which is not in `SessionView` (`protocol.ts:572-600`).
  - The session list cannot support the prompt's "open seasons": rows show status, participant, day/phase, practice and resumable, but no seed prefix, checksum or cache version (`session-list.tsx:39-59`).
  - The Guided header has no session chip; it shows mode, status, day/phase and rounds only (`GameScreen.tsx:751-765`).
  - Compare cannot prove isolation. It has no checksum, world id or per-field rows, and its `sameSeed` label says "different seeds; comparison is descriptive only" rather than showing state separation (`CompareScreen.tsx:122-134`).
  - No map checksum on any field card; array-valued observation entries such as layers are skipped (`field-desk.tsx:98-129`).
  - No close/dispose or checkpoint-reopen path in the client at all; the words "checkpoint" and "snapshot" do not appear in `src/_astro/src` except the run-detail snapshot count (`RunDetail.tsx:153`).
  - The isolation telemetry that exists is buried: `sessionSpatialTelemetry` (`session-commit.ts:49-59`) is serialized into operator telemetry (`dispatcher.ts:559-586`, `season/attempt.ts:615`) that no route projects.
  - No shared-cache warning can fire because no surface reads `liveRollupCacheStats()` (`rollup-cache.ts:229-248`).
  - No evidence rows for ownership, keys, raster, cache, dirty signalling or disposal; the recap's only "gates" are outcome and profitability (`season-recap.ts:218-231`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
