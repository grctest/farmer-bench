# Grid-snapshot-replay farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/08-grid-snapshot-replay-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - grid snapshots are persisted as sorted chunk deltas, verified by hash, and restored by a CLI replay that compares the resumed checksum (`grid-snapshots.ts:228-267`, `replay.ts:343-380`), but the Guided Farm has no checkpoint card, replay dialog, comparison or replay evidence; the grid drawer explicitly defers snapshots and checkpoints to `get_grid_status` (`grid-telemetry.tsx:1063-1066`).

## What the prompt asks for

- Snapshot ids, checksums and a replay path visible in the normal interface, not only in JSON.
- Taking a checkpoint as a checksummed record of the field's live grid world.
- A restore that returns byte-identical rasters and refuses a tampered checksum.
- Deterministic encoding: dirty chunks sorted, delta payload identical across replays.
- A real phase commit writing grid rows to storage, not only a test fixture.
- Reading the newest snapshot, verifying hashes and ordering by field.
- Stopping and replaying from the persisted record to reproduce the uninterrupted final fingerprint.
- A season report distinguishing an in-memory check from a persisted replay.
- A checkpoint list, snapshot detail, replay dialog with branch behaviour, a side-by-side result and a tampered state.
- Replay never overwrites the original run; the current run stays as a branch.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Snapshot ids and checksums in the interface | no | partial | partial | `get_grid_status` returns `snapshotId`, per-layer `deltaChecksum` and `dirtyChunkIds` (`grid.ts:231-241`); the Runs detail shows only record and field counts (`RunDetail.tsx:162-167`) |
| Snapshot the live grid with a checksum | yes | yes | yes | `persistGridSnapshots` writes base rasters plus per-layer deltas with a record hash (`grid-snapshots.ts:40-69`) |
| Restore in memory and refuse tampering | yes | yes | yes | `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228-267`) and `assertRestoredGridChecksum` (`grid-snapshots.ts:163-202`); a bad record hash throws (`grid-snapshots.ts:106-111`) |
| Encode deterministically | yes | yes | yes | Layer keys are sorted (`grid-snapshots.ts:72-83`) and `dirtyList()` walks chunk indices in ascending order (`grid.ts:258-264`) |
| Persist at a real phase commit | yes | yes | yes | `writeSnapshot` runs in a transaction and prunes by retention (`run-store.ts:502-507`); phase/nightly cadence (`run-store.ts:267-275`) |
| Read newest, verify hashes, order by field | yes | yes | yes | Latest state snapshot id (`grid-snapshots.ts:116-130`), `ORDER BY field_id` read (`grid-snapshots.ts:92-94`), hash check (`grid-snapshots.ts:106-111`) |
| Replay the season and compare fingerprints | partial | partial | no | The CLI replay restores snapshots, computes both checksums and reports `resumedMatches` (`replay.ts:343-380`); nothing in the dashboard |
| Checkpoint list and card | no | no | no | No checkpoint component exists; the History desk lists state snapshots only (`history-desk.tsx:443-509`) |
| Replay dialog with branch choice | no | no | no | The Runs Replay panel seeks state frames with no branch concept (`RunDetail.tsx:311-443`) |
| Post-replay side-by-side comparison | no | no | no | CLI JSON only (`replay.ts:360-380`) |
| Tampered state with disabled Replay | no | partial | no | The engine throws on a record hash or checksum mismatch (`grid-snapshots.ts:106-111`, `:195-200`); no UI state renders it |

Legend: yes = the mode can do this today; partial = a fragment exists but not the player-facing requirement (a raw tool read counts as partial); no = nothing in that mode.

## Gaps

- No checkpoint surface exists in the Guided Farm or the Office. The Field desk's grid drawer ends with "Snapshot layers and checkpoints need a run store attached; open get_grid_status for the persisted snapshot read" (`grid-telemetry.tsx:1063-1066`).
- Grid snapshot truth is not on `TurnContext`: `SpatialFieldView` (`protocol.ts:3644-3697`) carries no snapshot id, delta checksum or dirty chunk ids; the only read is the tool payload (`grid.ts:214-241`).
- The Runs Replay panel replays state frames, not grid rasters: it slides frames, inspects a frame state and diffs ticks (`RunDetail.tsx:311-443`; route `runs.ts:464-534`). It has no branch, no restore and no fingerprint comparison.
- The History desk Snapshot drawer lists committed state snapshots with day, phase, tick and state hash (`history-desk.tsx:443-509`) but no checksum, layers or replay action; its own copy says restore is used only by resume and branch (`history-desk.tsx:638-643`).
- Persisted grid replay is CLI-only (`replay.ts:343-380`); no dashboard route serves it. The Runs detail exposes just `gridStatus.records` and `fields` (`runs.ts:427-436`).
- Nothing labels the verification level: an in-memory round trip and a persisted replay look the same to a player because neither is shown.
- No branch management, no "return to original", no "replay anyway" path, and no visible protection of the last good checkpoint. `pruneSnapshots` deletes all but the newest N (`snapshot-storage.ts:29-58`) while retention defaults to 0, which disables pruning by default (`run-store.ts:274-306`).
- No empty state ("No checkpoints yet"), no tampered card, no progress status, and no glossary entry for "checkpoint".

## Proposed UX

- **Checkpoints entry (season menu):** one row `Checkpoints · 4 saved · latest day 120` opens a checkpoint list. It is one layer down, never a permanent panel.
- **Checkpoint list:** a table sorted newest first with columns day, field, snapshot, checksum prefix, layers, size and verification level (`in-memory` or `persisted replay`). Row actions: `Inspect`, `Replay`, `Delete`. No free-text id input.
- **Snapshot detail:** day, phase, fields and layers included, grid dimensions, checksum prefix with copy, and the delta summary ("4 layers, 24 chunks, 1,152 cells"). A tampered record shows "This snapshot does not match its checksum" and disables Replay.
- **Replay dialog:** "Replaying restores Day 120 exactly and creates a new branch. Your current run stays saved." Shows the checkpoint's day, layers, checksum and verification level, plus a branch radio (`Keep current run` default, `Switch to replay`), before the Replay button enables. A warning that replay takes time sits beside a determinate progress bar with "restoring chunk 12 of 40".
- **Replay result:** side-by-side fingerprints (restored vs original), cells compared, a `match` or `differs` stamp, and buttons `Return to original` and `Close`. The dialog stays until dismissed.
- **Season report Replay evidence card:** rows `Snapshot checksum`, `Delta determinism`, `Round-trip`, `Persisted replay`, `Settlement`, each pass, fail or unavailable with a short detail; an in-memory-only check is labelled as such.
- **Primary flow:** a daily checkpoint appears -> the player inspects it -> replays into a branch -> sees both fingerprints match -> returns to the original or continues the branch. Nothing is lost by trying.

## Data and server needs

- A checkpoint projection on `TurnContext` or a dedicated route: `{ snapshotId, day, phase, fields: [{ fieldId, checksumPrefix, layers, dirtyChunks }], verification: 'in-memory' | 'persisted', sizeBytes }` sourced from `gridSnapshotStatus` and `gridSnapshotDeltaStats` (`grid-snapshots.ts:133-158`, `:210-221`).
- Extend `RunDetail.gridStatus` (`runs.ts:427-436`) from counts to the per-field delta stats and verification level.
- A replay endpoint that wraps `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228-267`) and returns both checksums plus `resumedMatches`, mirroring the CLI output (`replay.ts:343-380`).
- Branch metadata in the run store so "keep the current run" is real; the existing snapshot truncate/checkpoint seams are `checkpointRun` and `truncateRunAfter` (`run-store.ts:151-171`).
- A dirty-chunk list per layer from `record.deltas[].gridChunks` (`grid-snapshots.ts:22-28`), bounded and paginated like `get_grid_status`.
- Never decode or compare rasters in the UI; checksums and counts are engine values.

## Accessibility

- Checkpoints are a real table with text statuses, not a row of icons; each row has a caption naming its field and day.
- Keyboard: move the list, open a checkpoint, confirm or cancel the replay, and return focus to the row after the dialog closes.
- Checksums are copyable with a short prefix and the full value on demand.
- Reduced motion: the progress bar is determinate and the comparison appears at the end; no map reassembly animation.
- "Checkpoint" is explained as "a saved copy of the farm" on first use, ideally in the glossary.
- At 360 px the table becomes stacked rows and the comparison stacks with no horizontal overflow; row actions are 44 px targets.
- Axe-clean with the replay dialog open; the "match" stamp's accessible name includes both fingerprint values.

## Player mental model and learnability

- **Prerequisites:** the student knows a saved copy can restore a game.
- **Likely misconception:** "A snapshot saves only the field picture." The snapshot detail corrects it by listing the grid layers it contains.
- **First success:** replaying a checkpoint and seeing the same map and fingerprint.
- **Teaching order:** checkpoint card, snapshot detail, replay dialog, comparison.
- **Safe practice:** replay forks by default and the original stays, so trying costs nothing.

## Usability risks

- **The player overwrites the original run** - prevention: replay forks by default with an explicit branch choice; recovery: `Return to original`.
- **A damaged snapshot is replayed** - prevention: the checksum gate disables Replay and names the mismatch; recovery: choose another checkpoint.
- **Trust risk: "match" is claimed after an in-memory-only restore** - prevention: the verification level is labelled on the card and the result; recovery: persisted replay evidence.
- **A replay silently uses a snapshot from another ruleset** - prevention: the ruleset is shown in the detail; recovery: pick a matching checkpoint.
- **The progress bar is the only sign the replay is running** - prevention: a text status beside it; recovery: Cancel keeps the original run.
- **Deleting a checkpoint removes a day's only copy** - prevention: Delete names the day and refuses the last good checkpoint; recovery: an automatic checkpoint before deletion.

## Emotional experience and pacing

- **Before:** caution about rewinding.
- **During:** watching chunks tick off with a readable status.
- **After:** relief when the fingerprints match; honest concern when they do not, with both values kept.
- **Peak and ending:** the fingerprint match is the peak; the ending is a branch you can trust. Remove the fear of losing progress.

## Juice and feedback moments

- **Checkpoint taken** (level 1): the card stamps with a checksum; reduced motion: static; sound: a camera click, opt-in.
- **Replay matches** (level 3, milestone): the comparison seal closes and both fingerprints align; reduced motion: static match; sound: a warm completion, opt-in.
- **Tamper detected** (level 2): the card turns amber with a broken-seal icon and the words "does not match its checksum"; reduced motion: static; sound: none.

## Open questions

- Should checkpoints be automatic, manual, or both?
- How many branches can a student manage before it gets confusing?
- Should a mismatch block replay or allow "replay anyway" with a warning?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A checkpoint shows its id, checksum and the layers it contains.
- [ ] A tampered snapshot is rejected before replay.
- [ ] Replay from a persisted checkpoint restores the same final fingerprint as the uninterrupted run, or is labelled unavailable.
- [ ] Replay never overwrites the original run.
- [ ] The comparison shows what was compared and at what verification level.
- [ ] Checkpoints are ordered and readable by field.
- [ ] Checkpoints are chosen from a sorted table with day, field, checksum prefix and verification level; no snapshot id is typed.
- [ ] The replay deal (day, layers, branch behaviour, verification level) is visible before Replay, and the result ends in a side-by-side receipt.
- [ ] No raw snapshot id, chunk key or storage row appears on the card; ids live in the detail disclosure with copy.
- [ ] At 360 px there is no horizontal overflow, row actions are 44 px, and axe is clean with the replay dialog open.
- [ ] A test names the behaviour: a tampered checksum disables Replay and the card says "does not match its checksum".

## Core dependencies (out of scope)

- Snapshot storage, the SQLite commit and replay are engine and persistence concerns (`persistence/grid-snapshots.ts`, `run-store.ts`).
- The checksum and delta encoding are engine-owned (`spatial/grid-tick.ts`, `spatial/io.ts`).
- Branch semantics for a replayed run are a run-store design decision.
- If a persisted replay is not available, the UI shows the in-memory verification only, clearly labelled.
