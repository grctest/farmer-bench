# Grid-snapshot-replay farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - grid snapshots are persisted, hash-verified and restorable by the CLI, and the AI cockpit can page replay frames and diff states, but the Guided Farm has no checkpoint card, replay dialog, branch, checksum comparison or replay evidence; no dedicated dashboard surface shows a snapshot id or checksum - only counts - and the raw grid tool output is the sole exception.

## What the prompt asks for

- A Checkpoints entry in the season menu with a checkpoint list (date, day, field, id, checksum prefix, size, newest first) and an honest empty state.
- A snapshot detail showing the layers included, grid dimensions, phase and checksum.
- A replay dialog explaining what will be restored, that the current run is kept as a branch, and that replay takes time.
- A replay result with side-by-side checksums, a match stamp and the number of cells compared.
- A tampered state that disables replay before it starts.
- A post-replay comparison and a Season report Replay evidence card that distinguishes an in-memory check from a persisted replay.
- Automation that checkpoints daily without ever deleting the last good checkpoint or replacing the original run with a replay.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Find the saved farm (ids, checksums, replay path) | partial | partial | partial | `get_grid_status` returns snapshot id, layer, delta checksum and dirty chunk ids as raw tool data (`grid.ts:231`); `RunDetail.tsx:160` shows only "N records across M fields" |
| Snapshot with a checksummed record | no | no | no | Engine-side only: `grid-snapshots.ts:40` writes `record_hash`; `snapshot-storage.ts:104` persists on each state snapshot |
| Restore in memory, refuse a tampered checksum | no | no | no | `grid-snapshots.ts:86` throws on a hash mismatch and `:228` restores a replay world, but only the CLI calls it (`replay.ts:355`) |
| Deterministic delta encode | no | no | no | `grid-snapshots.ts:72` `encodeAllLayerDeltas` sorts layers; no UI surface |
| Persist for real (storage, not a fixture) | no | no | no | `migrations.ts:175` `grid_snapshot` table; `grid-snapshots.ts:47` insert; invisible to players |
| Read the newest, verify hashes, order by field | no | no | no | `grid-snapshots.ts:86` orders by field id; no UI |
| Replay the season to the final fingerprint | no | no | no | CLI only: `replay.ts:370` reports `restoredFields`, `checksum`, `resumedChecksum`, `resumedMatches`; no dashboard route exposes it |
| Checkpoint list ordered and readable | no | no | no | No checkpoint concept in the game; `RecordsDialog` (`GameScreen.tsx:1059`) is entity records, not checkpoints |
| Tampered state with disabled replay | no | no | no | No surface renders the hash-mismatch error from `grid-snapshots.ts:86` |
| Replay never overwrites the original | no | no | no | No branch exists; the replay tab is read-only frame inspection (`RunDetail.tsx:284`) |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read reachable from More tools counts as partial); no = nothing in that mode.

## Gaps

- `src/_astro/src/islands/GameScreen.tsx` has no checkpoint entry anywhere; its dialogs are Office, Shop, Records, More tools, Handbook, Day recap and Season recap (plus onboarding). A student cannot take, inspect or replay a checkpoint.
- `src/_astro/src/islands/RunDetail.tsx:160` collapses all grid snapshot data to a count; snapshot ids, layers, checksums and sizes that `gridSnapshotStatus` already computes (`grid-snapshots.ts:133`) are never rendered.
- `src/_elysia/app/src/routes/runs.ts:384` exposes replay frames and `:461` exposes a replay state view built from `buildObservation`, but no route restores grid snapshots or compares restored and resumed checksums. The CLI (`replay.ts:370`) does this and the dashboard cannot.
- The replay tab (`RunDetail.tsx:284`) shows tick, day, phase and `stateHash`, and can diff two frames, but it never labels the verification level and has no grid checksum comparison.
- There is no branch model: snapshots are pruned by retention (`manager.ts:1220` `snapshotMode: 'phase'`, `:1221` retention 2920) and replay is inspection only, so "the original run stays saved" is true only because nothing can replace it.
- `src/_astro/src/game/glossary.ts` has no "Checkpoint" entry, so the first-use explanation has no home.
- `src/_astro/src/components/game/journal-panel.tsx` has no checkpoint or replay category, so a replay receipt could not be filed where results live.

## Proposed UX

- **Checkpoints entry:** a `Checkpoints` tab beside `turns` in the Farm journal (`journal-panel.tsx:48`) and a matching shortcut in the season menu. The list is a table grouped by field, newest first: day and phase, field, snapshot id prefix, checksum prefix, size, and a status word (`verified`, `tampered`, `in-memory only`).
- **Checkpoint card:** selecting a row opens a detail with grid dimensions, `cellM`, the layer list with per-layer delta checksums, dirty chunk count, and two buttons: `Verify checksum` and `Replay from here`.
- **Replay dialog:** "Replaying restores Day 120's field grid exactly and creates a replay branch. Your current run stays saved." plus a time warning and a `Replay` confirm; the dialog names the field and the snapshot id, never a raw JSON blob.
- **Replay progress and result:** a determinate bar driven by job progress (`JobProgressView`, `protocol.ts:412`), then a result card with two columns - original checksum and restored checksum - a `match` or `differs` stamp, the cells compared, and the verification level (`persisted replay` or `in-memory check only`).
- **Tampered checkpoint:** the card turns amber with a broken seal and the replay button is disabled with "This snapshot does not match its checksum. Choose another checkpoint."
- **Branch tray:** after a replay, a small tray shows `Original run` and `Replay branch`, with `Return to original`; the original is never overwritten.
- **Empty state:** "No checkpoints yet. Finish a day to create one."
- **Primary flow:** open Checkpoints -> inspect a snapshot -> verify -> Replay -> read the dialog -> confirm -> watch the bar -> compare checksums -> keep or return.

## Data and server needs

- Extend `RunDetail.gridStatus` (`protocol.ts:176`) from counts to `fields: [{ fieldId, snapshotId, layers: [{ layer, deltaChecksum, dirtyChunkIds, chunkCount, cells }], recordHashPrefix }]` sourced from `gridSnapshotStatus` and `gridSnapshotDeltaStats` (`grid-snapshots.ts:133`, `:204`).
- Add `GET /api/runs/:runRef/checkpoints` and `GET /api/runs/:runRef/checkpoints/:snapshotId` returning ids, layers, checksums and sizes; never return the seed (`grid_snapshot.seed` stays server-side).
- Add `POST /api/runs/:runRef/replay-from-checkpoint` that calls `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228`) and returns `{ restoredChecksum, resumedChecksum, matches, verificationLevel, cells, branchId }`.
- Add a branch identity to run metadata if branches become real (`run-manifest.ts`), so the original and the replay are both addressable.
- Forward checkpoint status into `TurnContext` if the Guided Farm must show it without an extra fetch.
- Keep checksums engine-computed; the UI only formats and compares strings.

## Accessibility

- Checkpoints are a real table with text statuses, not a row of icons; column headers are sortable by keyboard.
- Keyboard path: tab into the list, arrows move, Enter opens, Escape closes the replay dialog, the confirm button is focused first in the dialog.
- Checksums are copyable with a short prefix; the full value is available on demand and never truncated in the copied text.
- Reduced motion: replay progress is a determinate bar and the map updates once at the end, with no reassembly animation.
- "Checkpoint" is explained on first use as "a saved copy of the farm" through the glossary.

## Player mental model and learnability

- **Prerequisites:** the student knows a saved copy can restore a game.
- **Likely misconception:** "A snapshot saves only the field picture." The snapshot detail must list the grid layers it contains, so the student sees it is the whole grid world.
- **First success:** replaying a checkpoint and seeing both checksums match.
- **Teaching order:** checkpoint list, snapshot detail, verify, replay, compare, branch return.
- **Safe practice:** a replay forks by default and the original stays, so trying costs nothing.

## Usability risks

- **The player overwrites the original run** - prevention: replay always branches, with an explicit dialog; recovery: `Return to original` in the branch tray.
- **A damaged snapshot is replayed** - prevention: the checksum gate disables replay; recovery: pick another checkpoint.
- **Trust risk: "match" is shown after an in-memory-only restore** - prevention: the verification level is labelled on the result card; recovery: run the persisted replay when a run store is attached.
- **The player expects an exact restore but the ruleset changed** - prevention: the checkpoint detail shows the ruleset; recovery: choose a matching checkpoint.

## Emotional experience and pacing

- **Before:** caution about rewinding, and doubt that anything was really saved.
- **During:** watching a determinate replay bar with the snapshot id in view.
- **After:** relief when both checksums match; concern when they do not, with a clear next step.
- **Peak and ending:** the checksum match is the peak; the ending is a branch you can trust. Remove the fear of losing progress.

## Juice and feedback moments

- **Checkpoint taken** (level 1): the card stamps with a checksum; reduced motion: static; sound: a camera click, opt-in.
- **Replay matches** (level 3): the two checksum columns merge into one match stamp; reduced motion: static match; sound: a warm completion, opt-in.
- **Tamper detected** (level 2): the card turns amber with a broken seal; reduced motion: static; sound: a low alert, opt-in.

## Open questions

- Should checkpoints be automatic, manual, or both?
- How many branches can a student manage before the tray becomes confusing?
- Should a mismatch block replay or allow "replay anyway" with a warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A checkpoint shows its id, checksum and the layers it contains.
- [ ] A tampered snapshot is rejected before replay.
- [ ] A persisted replay restores the same final fingerprint as the uninterrupted run, or is labelled unavailable.
- [ ] Replay never overwrites the original run.
- [ ] The comparison shows what was compared and at what verification level.
- [ ] Checkpoints are ordered and readable by field.

## Core dependencies (out of scope)

- Snapshot storage, the SQLite commit and replay are engine and persistence concerns (`persistence/grid-snapshots.ts`).
- The checksum and delta encoding are engine-owned (`grid-tick.ts` `encodeRecordFieldDelta`).
- If a persisted replay is unavailable, the UI shows the in-memory verification only, clearly labelled.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - `src/_astro/src/islands/GameScreen.tsx` has no checkpoint entry anywhere; its dialogs are Office, Shop, Records, More tools, Handbook, Day recap and Season recap (plus onboarding). A student cannot take, inspect or replay a checkpoint.
  - `src/_astro/src/islands/RunDetail.tsx:160` collapses all grid snapshot data to a count; snapshot ids, layers, checksums and sizes that `gridSnapshotStatus` already computes (`grid-snapshots.ts:133`) are never rendered.
  - `src/_elysia/app/src/routes/runs.ts:384` exposes replay frames and `:461` exposes a replay state view built from `buildObservation`, but no route restores grid snapshots or compares restored and resumed checksums. The CLI (`replay.ts:370`) does this and the dashboard cannot.
  - The replay tab (`RunDetail.tsx:284`) shows tick, day, phase and `stateHash`, and can diff two frames, but it never labels the verification level and has no grid checksum comparison.
  - There is no branch model: snapshots are pruned by retention (`manager.ts:1220` `snapshotMode: 'phase'`, `:1221` retention 2920) and replay is inspection only, so "the original run stays saved" is true only because nothing can replace it.
  - `src/_astro/src/game/glossary.ts` has no "Checkpoint" entry, so the first-use explanation has no home.
  - `src/_astro/src/components/game/journal-panel.tsx` has no checkpoint or replay category, so a replay receipt could not be filed where results live.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
