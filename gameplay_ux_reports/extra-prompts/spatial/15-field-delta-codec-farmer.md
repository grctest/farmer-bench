# Field-delta codec - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the persisted field codec is real and replay verifies it (`grid-tick.ts:1541-1694`, `grid-snapshots.ts:51-55`, `:228-267`), and `get_grid_status` exposes each snapshot layer's delta checksum and dirty chunk ids (`tools/registry/grid.ts:231-240`), but the dashboard has no checkpoint detail, no codec name or version, no mismatch banner and no replay-codec evidence card; the Runs replay tab replays state frames, not grid checkpoints (`RunDetail.tsx:284-307`).

## What the prompt asks for

- Snapshot ids, checksums and a replay path are visible before the player acts.
- A tick marks the correct grid chunks dirty for each layer.
- The live codec packs sorted dirty chunks with per-chunk lengths and a deterministic payload.
- Replay restores a byte-identical raster without mutating the base and rejects a geometry mismatch.
- The caller that writes grid records carries the field-level delta, not the bench delta.
- The snapshot-delta module is labelled as a bench helper, not the persistence path.
- Stopping and replaying from the persisted record reproduces the rasters and final fingerprint of the uninterrupted run.
- The season report says whether the persisted codec actually round-tripped.
- Surfaces: checkpoint detail's Delta record card, the replay dialog, the codec mismatch banner, the season report's Replay codec evidence card, the Manual snapshot fields in the grid status read and checkpoint form, and the AI job view's codec name, version, chunk ids and checksums.
- Delta record card: codec name and version, base snapshot, chunk count, byte size and checksum.
- Chunk list: chunk id, layer, length and a "sorted" marker.
- Replay dialog: the codec, the target day and a "creates a new branch" note.
- Mismatch banner: "This checkpoint was written with a different codec (bench). Replay may not restore exactly." with Inspect and Do not replay.
- Restore result: chunks restored out of total, the geometry check and the fingerprint comparison.
- Before commitment: "Replay will decode 48 chunks from the field delta record." After: "48/48 chunks restored. Fingerprint matches."
- Warnings for a geometry mismatch, a missing base snapshot or a codec older than the current one; a zero-length chunk is never hidden.
- Progression: an automatic checkpoint with simple replay, then the delta record detail, then codec comparison and evidence.
- Recovery: an older codec offers Inspect, not a silent replay; a geometry mismatch aborts and keeps the original; a differing fingerprint is a finding; a missing delta record shows unavailable and offers a fresh checkpoint.
- Crew work orders are part of the restored state and listed in the receipt; automation never replays over the original and never suppresses a mismatch.
- Accessibility: a copyable chunk table, plain codec version, icon and word for mismatch, keyboard list/replay/cancel, no chunk animation under reduced motion, "delta" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Codec name/version on a record | no | no | no | Two codecs exist (`grid-delta-v1`, `snapshot-delta.ts:10-17`; `grid-chunk-delta-v1`, `grid-tick.ts:1541-1552`) but neither name reaches the UI |
| Chunk ids, layers, lengths, sorted marker | no | partial | partial | `get_grid_status` returns `dirtyChunkIds` per snapshot layer and a delta checksum (`tools/registry/grid.ts:231-240`); no lengths or sort marker |
| Replay from a checkpoint | no | no | no | The Runs replay tab pages state frames (`RunDetail.tsx:284-307`); grid replay is engine-only (`grid-snapshots.ts:228-267`) |
| Geometry / checksum mismatch handling | no | no | no | Decode throws on geometry mismatch (`grid-tick.ts:1686-1689`) and checksum mismatch (`snapshot-delta.ts:109-110`); no UI shows the error or the original kept |
| Restore receipt (chunks restored / total) | no | no | no | `gridSnapshotDeltaStats` computes layers, chunks and cells (`grid-snapshots.ts:204-221`) but nothing renders it |
| Bench codec labelled as bench | no | no | no | `snapshot-delta.ts` is imported by the live codec (`grid-tick.ts:124-128`) with no player-facing label |
| Snapshot id / checksum visibility | no | partial | partial | Run summary shows a snapshot count (`RunDetail.tsx:153`) and grid record counts (`RunDetail.tsx:160-165`); `get_grid_status` has snapshot id, layer and checksums (`tools/registry/grid.ts:231-240`) |
| Replay codec evidence card | no | no | no | No spatial section in the recap (`season-recap.ts:295-303`) or the report card (`evidence-card.tsx:52-98`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- No checkpoint surface exists in the client; "checkpoint" and "codec" have zero matches in `src/_astro/src`. The only replay is the AI-run frame replay (`RunDetail.tsx:284-307`).
- The two codecs are indistinguishable to the player. The persisted wire record uses the field codec (`grid-snapshots.ts:51-55`) while the bench module keeps `grid-delta-v1` (`snapshot-delta.ts:10-17`), and nothing labels either.
- `get_grid_status` exposes only a flattened view: snapshot id, layer name, delta checksum and dirty chunk ids (`tools/registry/grid.ts:231-240`). Chunk lengths, byte size, base snapshot and sorted state stay inside the record.
- The restore path's verification is invisible: `restoreGridSnapshotsForReplay` returns the restored field ids, verified checksums and delta stats (`grid-snapshots.ts:228-267`), but no route projects them.
- A geometry or checksum mismatch aborts deep in the engine (`grid-tick.ts:1686-1689`, `snapshot-delta.ts:109-110`); the player sees a generic tool error code, not "chunk 12 has a geometry mismatch; the original was kept".
- Nothing shows "48/48 chunks restored" or a fingerprint comparison, so a partial restore cannot be told from a full one.
- No way to compare two records' codec versions, and no mismatch banner or Inspect action.
- No evidence card for dirty marking, encode, decode, persistence caller, bench separation or replay.

## Proposed UX

- **Checkpoint list** in the run summary (the snapshot count row expands): one row per checkpoint with day/phase, field count, codec badge ("field v1"), chunk count and a short checksum. Selecting one opens the Delta record card. This is one panel, not a new screen.
- **Delta record card.** Header: codec name and version, base snapshot id, chunk count, byte size and checksum (copyable). Body: a compact chunk table - chunk, layer, length, sorted ✓ - paged at 10 rows with a summary line "48 chunks · 7 layers · 12.4 KB".
- **Replay dialog.** Names the codec, the target day and "Creates a new branch; the original run is untouched." Primary Replay, secondary Cancel. If the codec is not the current one, the primary becomes "Inspect record" and Replay is disabled with the reason.
- **Restore receipt.** A progress list of chunks restored out of total, the geometry check, and the fingerprint before/after with a match or mismatch badge. A mismatch keeps the original and offers "Report a finding" with both values.
- **Mismatch banner.** Amber, icon plus words: "This checkpoint was written with a different codec (bench). Replay may not restore exactly." Actions: Inspect, Do not replay.
- **Replay-codec evidence card** in the season report: dirty chunks, encode, decode, persistence caller, bench separation and replay, each pass / fail / unavailable.

Primary flow: open a run → expand checkpoints → open a delta record → read codec and chunks → Replay → read the receipt (48/48, fingerprint matches) → keep or delete the checkpoint.

## Data and server needs

- Expose `GridSnapshotRecord` metadata and `gridSnapshotDeltaStats` (`grid-snapshots.ts:204-221`) through the runs route: snapshot id, per-layer chunk ids, `chunkLens`, byte size, delta checksum, archive checksum.
- Add a replay endpoint that calls `restoreGridSnapshotsForReplay` (`grid-snapshots.ts:228-267`) and returns restored fields, verified checksums and delta stats without mutating the live run.
- Carry the codec id/version from the record (`kind: 'grid-chunk-delta-v1'`, `grid-tick.ts:1453-1455`) into the protocol, plus a label for the bench codec.
- Extend `RunDetail` (`protocol.ts:171-189`) or add a `grid` section to `RunReportView` (`protocol.ts:262-268`).
- Surface base snapshot id and the branch relation in the session/run protocol so the dialog can honestly say "new branch".
- Project work orders restored with the grid so the receipt can list them.
- Keep checksums and chunk ids in the redacted payload; they are not seeds.

## Accessibility

- Chunk ids are a table with a caption and column headers, copyable, in grouped characters.
- The codec version is plain text, and a mismatch is an icon plus a word, never amber alone.
- Keyboard: open the record, page the chunk list, start or cancel replay; focus returns to the checkpoint row on close.
- Reduced motion: chunk rows update in place with no tick animation (`global.css:215-227`).
- "Delta" is explained on first use as "only what changed", and the restore receipt always states units (chunks, layers, bytes).

## Player mental model and learnability

- **Prerequisites:** the student knows a save can store only the changes and that a replay should reproduce a run.
- **Likely misconception:** "Any replay codec gives the same result." The codec name on the record and the mismatch banner correct it.
- **First success:** replaying a checkpoint and seeing 48/48 chunks restored with a matching fingerprint.
- **Teaching order:** checkpoint → delta record → replay → mismatch.
- **Safe practice:** replay branches, so the original run stays intact and a bad restore is discarded.

## Usability risks

- **Replay silently uses the wrong codec** - prevention: the codec is named in the dialog and the receipt; recovery: inspect or abort.
- **A missing chunk is treated as unchanged** - prevention: the chunk count and full list are shown; recovery: abort the restore.
- **Trust risk: a match stamp after a partial restore** - prevention: "48/48" is always shown, never just "match"; recovery: file a finding.
- **The last checkpoint is deleted** - prevention: a confirmation that keeps the newest checkpoint; recovery: the dialog explains there is nothing left to restore from.

## Emotional experience and pacing

- **Before:** trust in the checkpoint, with no reason to think about codecs.
- **During:** watching chunks restore, with a quiet screen and one clear progress line.
- **After:** confidence when the counts match; focused concern, not panic, on a mismatch.
- **Peak and ending:** the 48/48 with a fingerprint match is the peak; the ending is a clean branch. Remove silent failure.

## Juice and feedback moments

- **Delta record opens** (level 1): chunk rows sort into order; reduced motion: instant; sound: none.
- **Chunks replay** (level 2): rows tick off one by one, capped at 10 per frame; reduced motion: the final list; sound: soft ticks, opt-in.
- **Codec mismatch** (level 2): an amber banner with both versions; reduced motion: static; sound: one low note, opt-in.
- **Replay matches** (level 3, milestone): the fingerprints merge into a single match stamp; reduced motion: static stamp; sound: a warm completion, opt-in.

## Open questions

- Should students ever see chunk ids, or only the summary and the receipt?
- When a checkpoint uses an older codec, is Inspect enough, or should we offer a migration?
- Is a branch model the right mental model for replay, or does it confuse "my run" with "a copy"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The checkpoint detail names the codec used and the chunk count.
- [ ] Replay decodes the same codec that persistence wrote.
- [ ] A geometry mismatch or missing chunk aborts the restore and keeps the original.
- [ ] The restore receipt reports chunks restored out of total and the fingerprint comparison.
- [ ] A bench-only codec is labelled as not used for replay.
- [ ] Evidence rows are pass, fail or unavailable.

## Core dependencies (out of scope)

- The delta codec, chunk layout and checksum are engine-owned (`grid-tick.ts:1541-1694`, `snapshot-delta.ts`).
- Persistence chooses the codec (`grid-snapshots.ts:40-69`); the UI only displays it.
- Older codecs may be unsupported, and the UI must say so rather than attempt a guess.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-03-observability-operations-spatial.md`.
- **Delivered since the report** (wave run, per the area plan): notices/domains/capacity/cash-flow/spatial projections, Farm Desk shell, Zone Board with quality, Work Orders desk with coverage receipt, Grid telemetry drawer, Day Clock/sleep dialog, Night desk, spatial evidence card.
- **Still open:**
  - No checkpoint surface exists in the client; "checkpoint" and "codec" have zero matches in `src/_astro/src`. The only replay is the AI-run frame replay (`RunDetail.tsx:284-307`).
  - The two codecs are indistinguishable to the player. The persisted wire record uses the field codec (`grid-snapshots.ts:51-55`) while the bench module keeps `grid-delta-v1` (`snapshot-delta.ts:10-17`), and nothing labels either.
  - `get_grid_status` exposes only a flattened view: snapshot id, layer name, delta checksum and dirty chunk ids (`tools/registry/grid.ts:231-240`). Chunk lengths, byte size, base snapshot and sorted state stay inside the record.
  - The restore path's verification is invisible: `restoreGridSnapshotsForReplay` returns the restored field ids, verified checksums and delta stats (`grid-snapshots.ts:228-267`), but no route projects them.
  - A geometry or checksum mismatch aborts deep in the engine (`grid-tick.ts:1686-1689`, `snapshot-delta.ts:109-110`); the player sees a generic tool error code, not "chunk 12 has a geometry mismatch; the original was kept".
  - Nothing shows "48/48 chunks restored" or a fingerprint comparison, so a partial restore cannot be told from a full one.
  - No way to compare two records' codec versions, and no mismatch banner or Inspect action.
  - No evidence card for dirty marking, encode, decode, persistence caller, bench separation or replay.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
