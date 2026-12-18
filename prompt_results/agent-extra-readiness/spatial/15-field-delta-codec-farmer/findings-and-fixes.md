# Findings and fixes — field delta codec

**Verdict: PARTIALLY READY — 0 high, 3 medium, 4 low.**

Persistence does write the field-level `grid-chunk-delta-v1` record and the plain
`replay` command does apply it through `decodeFieldDelta`. Three medium gaps keep the
lens from passing: the doc-named producer has no live caller, resumed sessions never
apply the deltas, and the deltas are redundant over a full base raster (so replay
cannot prove the codec carries state).

Every finding below cites either a file/symbol pair with its live-caller chain or a
committed-artifact inventory. **No runtime probe was run** (fixed-seed dispatcher /
smoke probe and all tests skipped per operator); "source-verified" is static evidence.

---

## F1 [Medium] `encodeFieldDelta` — the doc-named producer — has no live caller in `src/`

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:2112-2128`.
- **Live-caller chain:** none in `src/`. The live writer is
  `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl:104`
  → `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:51`
  → `#encodeAllLayerDeltas:78`
  → `grid-tick.ts#encodeRecordFieldDelta:2135`
  → `#encodeGridChunkDelta:2085` → `#encodeChunkSlices:2059`.
  `encodeFieldDelta` is referenced only by committed tests:
  `tests/unit/engine/grid-tick-wiring.test.ts:438`,
  `tests/unit/engine/p1-spatial-realism.test.ts:220`,
  `tests/unit/engine/grid-audit-fixes.test.ts:604`.
- **Why:** `lat.md/spatial-realism.md:21,45` and `lat.md/spatial-internals.md:51`
  name `encodeFieldDelta` as the field-level codec used for phase-snapshot replay.
  An agent tracing the documented path finds a dead helper; the equivalent live
  entry point is `encodeRecordFieldDelta`. This is precisely the "published helper
  with no caller" defect the prompt asks to surface.
- **Fix:** either call `encodeFieldDelta(seed, fieldId, layer, world)` from the
  persistence writer (e.g., have `snapshotSessionGrid`/`persistGridSnapshots` use the
  live-world encoder), **or** collapse `encodeRecordFieldDelta` into
  `encodeFieldDelta` as one public entry point and update the three `lat.md`
  anchors to name the actual live producer.
- **Evidence:** source-verified caller inventory + committed-artifact (tests).

## F2 [Medium] Session resume and `replay --resume` never apply the persisted deltas

- **Where:** `src/farmbench/runner/dispatcher.ts#createSession:431-434`;
  `src/farmbench/cli/commands/replay.ts#runReplayResume:222-232`.
- **Live-caller chain (bug):**
  `cli/commands/replay.ts#runReplayResume:222`
  → `runner/dispatcher.ts#createSession:431`
  → `grid-tick.ts#restoreFieldGrid:433` (full base raster only; no delta overlay).
  **Contrast (working):**
  `cli/commands/replay.ts#runReplay:356`
  → `persistence/grid-snapshots.ts#restoreGridSnapshotsForReplay:246`
  → `grid-tick.ts#decodeFieldDelta`.
- **Why:** the record kind is `grid-chunk-delta-v1`, but a resumed session ignores
  its `deltas`. It is correct only because `restoreFieldGrid` restores complete base
  rasters. Writer and resumed-reader do not traverse the same codec, so a codec
  regression in the resume path would not be observed there.
- **Fix:** extract the overlay loop from `restoreGridSnapshotsForReplay:242-259`
  into a shared helper and call it from `createSession:431-434` (and thereby from
  `runReplayResume`), or pass `restoreGridSnapshotsForReplay`'s world into the
  session. Add a test that resumes with a deliberately corrupted delta and asserts
  the session fails or diverges.
- **Evidence:** source-verified (both caller chains).

## F3 [Medium] Persisted deltas are redundant over a full base, so replay cannot prove the codec

- **Where:**
  - `src/farmbench/engine/spatial/io.ts#snapshotGrid:80-119` — copies **every**
    layer into `record.layers` in full.
  - `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:51-55` —
    stores that full base **and** the deltas in one `grid-chunk-delta-v1` record.
  - `grid-snapshots.ts#restoreGridSnapshotsForReplay:242-259` — overlays deltas on
    the already-complete base.
  - `src/farmbench/cli/commands/replay.ts#resumedMatches:388` — compares a base-only
    `createSession` checksum against the base+delta replay checksum.
  - `grid-snapshots.ts#assertRestoredGridChecksum:163-202` — verifies `checksumV2`
    over the overlaid (full-base) raster.
- **Live-caller chain:** `writeSnapshotImpl:104 → persistGridSnapshots:51 →
  encodeAllLayerDeltas:78 → encodeRecordFieldDelta:2135`, and on read
  `runReplay:356 → restoreGridSnapshotsForReplay:246 → decodeFieldDelta`.
- **Why:** `encodeRecordFieldDelta:2145-2148` derives dirty chunks from the record's
  own dirty bits and packs those chunks' full values. The overlay therefore writes
  the same bytes the base already holds. A no-op delta still restores byte-identically
  and `resumedMatches` is true by construction — a metric that cannot change a
  decision. A wrong delta is caught only because the complete base lets
  `checksumV2` disagree. The committed UX spec records the same limitation
  (`ux_playwright/specs/extra-prompts/spatial/15-field-delta-codec-farmer.e2e.ts:158,183`).
- **Fix:** store the base raster with dirty-chunk cells blanked (or omit clean
  chunks / store only the sparse base) so `decodeFieldDelta` is the sole source of
  those cells; assert in `restoreGridSnapshotsForReplay` that the overlay changed
  the base; reframe `resumedMatches` as a delta-authenticated comparison.
- **Evidence:** source-verified + committed-artifact.

## F4 [Low] `computeDirtyChunks` is a bench/test-only twin of the live dirty authority

- **Where:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:16-40`.
- **Live-caller chain:** none in `src/`. Callers are
  `tests/unit/parallel-determinism.test.ts:91,101`,
  `tests/unit/engine/grid-audit-fixes.test.ts:50,563`, and
  `scripts/bench/parallel-bench.ts:31,198,201`. The live path uses `DirtyChunks`
  via `grid-tick.ts#encodeFieldDelta:2123` / `#encodeRecordFieldDelta:2145-2147`.
- **Why:** `lat.md/spatial-internals.md:49-51` presents it as part of live delta
  discovery; two dirty-chunk implementations exist and only one is live.
- **Fix:** call it from `encodeRecordFieldDelta` (diff record base vs current) to
  make it authoritative, or delete it and its doc claim.
- **Evidence:** source-verified + committed-artifact.

## F5 [Low] `get_grid_status` omits the codec geometry and record hash

- **Where:** `src/farmbench/tools/registry/grid.ts#invoke:231-240` (the
  `snapshotLayers` projection) and `#description:144`.
- **Live-caller chain:** `tools/registry.ts:135` registers `gridToolEntries`;
  `grid.ts:172` calls `getGridStatus` → `grid-snapshots.ts#gridSnapshotStatus:133-158`;
  `grid.ts:174-185` reads `readLatestGridSnapshots` for `delta.delta.checksum`.
- **Why:** the prompt (§4) requires snapshot id, layer, dirty-chunk ids and
  checksums — all four are present. But `kind`, `cells`, `cellsPerChunk`,
  `chunkLens` and the persisted `record_hash` are not, so an agent cannot name the
  writing codec or count/verify chunks from the tool (the committed UX spec flags
  this at `...15-field-delta-codec-farmer.e2e.ts:60,112,134`).
- **Fix:** add those fields from the persisted `GridChunkDelta` (available in
  `record.deltas`) to `snapshotLayers`, so a codec mismatch or lost chunk is
  observable in a `--seed 1` run.
- **Evidence:** source-verified + committed-artifact.

## F6 [Low] `latestGridSnapshotId` selects the newest state snapshot, not the newest grid-bearing snapshot

- **Where:** `src/farmbench/persistence/grid-snapshots.ts#latestGridSnapshotId:117-130`
  (`SELECT id FROM state_snapshot WHERE run_id = ? ORDER BY id DESC LIMIT 1`),
  consumed by `#readLatestGridSnapshots:90-91` and `#gridSnapshotStatus:145`.
- **Why:** a later state snapshot with no `grid_snapshot` rows hides earlier grid
  truth — replay restores nothing (empty array) rather than the last real raster.
- **Fix:** select the newest `snapshot_id` that has grid rows, e.g.
  `SELECT snapshot_id FROM grid_snapshot WHERE run_id = ? ORDER BY snapshot_id DESC LIMIT 1`,
  preserving the empty-array case for a run with no grid rows at all.
- **Evidence:** source-verified.

## F7 [Low] No full-year persisted-codec replay proof; committed test is self-referential

- **Where:** committed test inventory —
  `tests/unit/parallel-determinism.test.ts:91-95` (bench codec),
  `tests/unit/engine/grid-audit-fixes.test.ts:558-618` (inner codec hardening),
  `tests/unit/engine/p1-spatial-realism.test.ts:203-243,618-640` (field wrapper +
  persisted replay), `tests/unit/engine/grid-tick-wiring.test.ts:799-832` (8-phase
  resume), `tests/golden/canary-hashes.ts` (24 ticks per `lat.md/testing.md:27-29`).
- **Why:** no committed fixed-seed 365-day replay of the persisted grid codec, and
  no test that reconstructs rasters from the delta alone (F3), so "the persisted
  codec round-trips" is asserted only in a way the full base also satisfies.
- **Fix:** add a fixed-seed test that persists a mid-season grid, blanks dirty cells
  in the base, and asserts `restoreGridSnapshotsForReplay` rebuilds the exact raster
  and final `stateHash`; extend to a full 365-day season where feasible.
- **Evidence:** committed-artifact (test inventory).

---

## Verified working

- **source-verified** `persistGridSnapshots` writes `grid-chunk-delta-v1` records
  with sorted dirty chunks, explicit `chunkLens` and a verified SHA-256 record hash
  (`grid-snapshots.ts:40-83,101-113`; `grid-tick.ts:2059-2160`).
- **source-verified** `decodeFieldDelta` restores into a copy (base unmutated),
  rejects kind/base-length/chunkLens/geometry/sortedness mismatches, and delegates
  to the checksum-verifying shared `decodeDelta` (`grid-tick.ts:2163-2212`;
  `snapshot-delta.ts:121-182`).
- **source-verified** `encodeDelta`/`decodeDelta` are the shared low-level codec
  used inside both field encoders and the replay decoder, with deterministic,
  wall-clock-free bytes (`snapshot-delta.ts:78-118`).
- **source-verified** `get_grid_status` exposes snapshot id, layer, delta checksum
  and dirty-chunk ids (`tools/registry/grid.ts:231-252`).
- **source-verified** plain `replay` applies the field codec and `replay --resume`
  re-simulates phases with a `--strict` stateHash comparison
  (`cli/commands/replay.ts:214-286,355-389`).
- **source-verified** `gridLiveChecksum` hashes live bytes and changes on any raster
  divergence (`grid-tick.ts:295-314`).
- **committed-artifact** persisted wrapper round-trip and resume equality are
  covered by tests (see F7 list).

## Resolved since prior audit

The prior report in this folder (verdict "READY-WITH-GAPS", findings F1–F5) and the
committed digest `core_plans/_work/digests/C23-spatial-grid.md:95-104,127-129` were
treated as historical leads. Current source verification:

- **Prior F1 — "persisted codec round-trip has no committed test" → RESOLVED.**
  `tests/unit/engine/p1-spatial-realism.test.ts:203-243` covers
  `encodeFieldDelta`/`encodeRecordFieldDelta`/`decodeFieldDelta` at 1/5/10 m and
  `:618-640` drives `commitPhase → gridSnapshotStatus → restoreGridSnapshotsForReplay`;
  `tests/unit/engine/grid-tick-wiring.test.ts:424-454` and
  `tests/unit/engine/integration-handoff.test.ts:190-224` cover the wrapper and tool.
- **Prior F4 — "replay is restore, not re-simulation" → RESOLVED (partly).**
  `cli/commands/replay.ts#runReplayResume:248-286` advances phases and compares
  `resumedStateHash` with `--strict` exit 1 on mismatch. (It still restores base
  rasters only — see F2.)
- **C23 LOW-1 — "delta header unauthenticated / decoded float count unchecked" → largely RESOLVED.**
  `grid-tick.ts#decodeFieldDelta:2174-2201` now validates `chunkLens` length,
  `cellsPerChunk`, sorted/in-range chunk ids and per-chunk geometry; the persisted
  header is authenticated by `record_hash` (`grid-snapshots.ts:56-64,101-113`).
- **C23 "get_grid_status does not expose codec geometry" → PARTLY RESOLVED.**
  `get_grid_status` now exposes snapshot id, layer, delta checksum and dirty-chunk
  ids (`tools/registry/grid.ts:231-252`); it still omits `cellsPerChunk`,
  `chunkLens` and record hash (F5).
- **Prior F2 → still open as F2** (resume ignores deltas).
- **Prior F3 → still open as F4** (`computeDirtyChunks` has no live caller). The
  encode-side twin is the new F1 (`encodeFieldDelta` has no live caller), also noted
  in `core_plans/_work/findings_index.jsonl:1147`.
- **Prior F5 → still open as F6** (newest state snapshot, not newest grid rows).

## Evidence labels

- **source-verified** — read in this checkout.
- **committed-artifact** — committed doc/test/spec artifact cited by path/symbol.
- **runtime-probed** — none; fixed-seed dispatcher/smoke probe and tests were
  skipped per operator instruction, so no live behavior was re-observed.
