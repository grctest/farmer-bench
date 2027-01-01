# Prompt: The field-delta-codec farmer

Audit of `prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md` through one narrow lens: **the live `grid-chunk-delta-v1` replay codec is what persistence uses, not the bench snapshot-delta codec**. Re-derived from the current tree on 2026-12-29, fixed seed `1`.

## Verdict (after implementation, 2027-01-01)

**Ready — every gap this audit flagged is now enforced in the tree, and each one is covered by a regression test or a fixed-seed probe re-run on the fixed code.**

- **Persistence uses the field delta, not the bench delta:** unchanged and re-verified — `persistGridSnapshots` writes `grid-chunk-delta-v1` over the sorted dirty chunks through `encodeRecordFieldDelta` → `encodeChunkSlices` → the shared `encodeDelta`, with per-chunk `chunkLens` for 5/10 m edge chunks and a SHA-256 `record_hash` binding.
- **The delta is authoritative (F-02):** `persistGridSnapshots` now zeroes every dirty chunk cell in the stored base (`pruneDirtyBaseLayers`), so the record no longer stores the raster twice; a full-dirty record shrank from 36,408,701 B to 27,777,107 B.
- **One restore path (F-01):** `restoreGridRecord` restores the base, overlays every persisted delta through `decodeFieldDelta`, then verifies `checksumV2` **and** the FNV raster checksum. `createSession` (resume) and `restoreGridSnapshotsForReplay` (replay) both call it; a tampered base or delta now throws instead of silently restoring stale cells.
- **The night checkpoint is inspectable (F-03):** the Night close records the chunks it wrote (`lastNightClosedChunks`), persisted on the record and published by `get_grid_status.lastNightClosedChunkIds` and `gridSnapshotStatus.closedChunkIds`; the delta itself stays empty because the close clears the dirty set.
- **`encodeFieldDelta` is live (F-04):** `verify_grid_replay` (`liveFieldDeltas`) and `get_grid_delta` call it; the two `lat.md` sections that mis-attributed it are corrected.
- **Orientation before acting (F-05):** a managed run's opening frame carries its grid baseline (`openingGridSnapshots` → `store.createRun`), a session attached to a store adopts that frame, and `get_grid_status` publishes `recordHash`, `snapshotChecksumV2` and `lastNightClosedChunkIds` beside the snapshot/layer/delta rows. The observation carries `gridSnapshot {snapshotId, checksum, enablingTool, replayTool}`.
- **Dirty granularity is documented (F-06):** dirty tracking is per field (one `DirtyChunks` bitset per entry, shared by all layers); `computeDirtyChunks` is documented bench/test-only.
- **The smoke path can take a snapshot (F-07):** `bun run farmbench smoke --seed 1 --grid --snapshot --cellM 10` commits a managed run, persists the records and asserts `replayChecksum == liveChecksum`.
- **Year-scale evidence (F-08):** a 365-day dispatcher year (1460 ticks, 367 snapshots) with a persisted run store replays to the live checksum (`ebca03b5`), and `computeReferenceAttempts` now records per-seed `gridCodec` evidence so a regenerated reference artifact carries it. The committed `docs/reference/scripted-year-baseline.json` was not regenerated (it is a ~4-hour 1 m sweep); both new fields are optional in its schema.

## Original audit verdict (2026-12-29, pre-fix)

**Partially ready — the live persistence path really does encode with `grid-chunk-delta-v1` and the shared deterministic `encodeDelta`/`decodeDelta` codec, and a fixed-seed replay restores a byte-identical raster and matches the live checksum. But the persisted delta is redundant with the full base raster, the nightly checkpoint contains an empty delta, `encodeFieldDelta` has no live caller, session-resume never decodes deltas while the diagnostic replay path does, orientation shows no live grid or snapshot layers before the first tick, and there is no year-scale evidence that the persisted codec round-trips.**

- **Works:** `persistGridSnapshots` (`snapshot-storage.writeSnapshotImpl` ← `commitPhase` ← `commitSessionPhase` ← every phase resolution) stores `kind: 'grid-chunk-delta-v1'` for all 18 layers over the sorted dirty chunks, with per-chunk `chunkLens` for 2-D edge chunks; `encodeChunkSlices` feeds the packed vector through the shared `encodeDelta`, so the bench delta is *inside* the field delta rather than a separate path; `decodeFieldDelta` rejects sorted/range/geometry/payload corruption, leaves the base untouched, and reproduces the raster byte-for-byte; `restoreGridSnapshotsForReplay` restores a checksum matching `gridLiveChecksum` of the live session at an intra-day checkpoint (probe 02/04); `get_grid_status` exposes `snapshotId`, per-layer `layer`, `deltaChecksum` and `dirtyChunkIds` once a run store is attached.
- **Broken for an agent:** orientation — at tick 0, before acting, `get_grid_status` returns `snapshotId: 1` but `snapshotLayers: []` and `liveGrid: null` because the opening snapshot (`cli/commands/run.ts`) is written with no grid records, and no observation/briefing line exposes a snapshot id, checksum or replay path (`01-orientation.md`). The `bun run farmbench smoke --seed 1` path named in the prompt is a no-op clock smoke (`m0_noop_clock_smoke`) that runs no farm mechanics, so it cannot take a mid-season grid snapshot (`08-evidence-settlement.md`).
- **Redundant / mislabeled storage:** `persistGridSnapshots` keeps every cell of every base raster *and* adds a delta for every dirty chunk. Probe 02 measured `record_json` = 36,314,470 bytes against 11,649,600 bytes of raw Float32 base, with 2,912,400 delta cells duplicating cells already present in the base (`03-field-delta-encode.md`, F-02). The doc-comment "base rasters retained only for clean chunks" is not true.
- **Empty at the daily checkpoint:** Night clears the dirty bitset (`applyGridTickToState`), so every Night-committed snapshot persists 18 deltas with `gridChunks: []` and 0 delta cells (probe 02 STEP2). The latest snapshot an operator inspects at end of day carries no delta at all (`02-dirty-chunks.md`, F-03).
- **Two restore paths disagree:** `createSession` (`dispatcher.ts`) restores `gridSnapshots` through `restoreFieldGrid`, which reads only the base rasters and never decodes the deltas; only the diagnostic `restoreGridSnapshotsForReplay` overlays deltas. Today both agree because the base is full; if the base is ever pruned to clean chunks as documented, resume silently loses dirty cells (`04-field-delta-decode.md`, F-01).
- **Dead helper:** `encodeFieldDelta` (documented in `spatial-realism#Grid snapshots` and `spatial-internals#Delta encoding` as the replay encoder) has zero live callers in `src/` — only tests. Persistence calls `encodeRecordFieldDelta`; the grid tick never calls either (`03-field-delta-encode.md`, F-04).
- **Coarse dirty granularity:** one `DirtyChunks` bitset per `GridFieldEntry`, shared by all 18 layers, so every layer delta and every `get_grid_status` row repeats the same chunk list (`02-dirty-chunks.md`, F-06).
- **Not year-scale verified:** the committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) records only `finalHash` and economics — no grid checksum or delta stats — and the reference driver never opens a run store. No 365-day persisted-codec round-trip evidence exists (`08-evidence-settlement.md`, F-08).

## Evidence summary (original audit)

Implementation status for every finding is in [findings-and-fixes.md](findings-and-fixes.md#implementation-status); the re-run commands are in [verification.md](verification.md).

| Stage | Result | Evidence |
|---|---|---|
| 1. Orientation | partial — snapshot id only after tick; no live grid, no snapshot layers, no replay path before acting | probe 01, source |
| 2. Dirty chunks | pass + caveat — field-global dirty bits, all 18 layers, cleared at Night | probe 02, source |
| 3. Field delta encode | pass + redundancy — sorted chunks, `chunkLens`, deterministic payload; base duplicated | probe 02/03, source |
| 4. Field delta decode | pass — byte-identical, base untouched, geometry/corruption rejected; resume path skips deltas | probe 03/04, source |
| 5. Persistence call | pass — live chain writes `grid-chunk-delta-v1` via `encodeRecordFieldDelta` | probe 02, source |
| 6. Bench codec check | pass — `encodeDelta` is shared inside the field delta, not a separate persistence path | source |
| 7. Replay | pass on a short fixed-seed horizon; no 365-day replay | probe 04, unit-test source |
| 8. Evidence and settlement | partial — no year-scale grid evidence; smoke is a no-op | probe 05, artifact |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-dirty-chunks.md](02-dirty-chunks.md)
- [03-field-delta-encode.md](03-field-delta-encode.md)
- [04-field-delta-decode.md](04-field-delta-decode.md)
- [05-persistence-call.md](05-persistence-call.md)
- [06-bench-codec-check.md](06-bench-codec-check.md)
- [07-replay.md](07-replay.md)
- [08-evidence-settlement.md](08-evidence-settlement.md)

## Method

- Read `README.md` and the non-test `lat.md` docs only (no `plans/`, no `deferred/`, no `lat.md/tests/**`, no `lat.md/.cache/**`).
- Traced every helper named by the prompt to its live callers with `rg` across `src/`, `scripts/` and `tests/` (table in `verification.md`).
- Ran five short fixed-seed (`--seed 1`) probes with Bun 1.5.0 through the public dispatcher (`createSession`/`invokeTool`) plus `bun run farmbench smoke --seed 1`; probe sources and outputs are quoted inline and recorded in `verification.md`.
- Evidence classes: `runtime-probed` for probe results, `source-verified` for caller chains, `year-scale-reference` for the committed 365-day artifact.
- A full live 365-day dispatcher year was not run: ~10 s+ per simulated day makes it impractical here (recorded in `verification.md`).
