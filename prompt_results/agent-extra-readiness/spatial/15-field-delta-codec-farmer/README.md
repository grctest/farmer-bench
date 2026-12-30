# Prompt: The field-delta-codec farmer

Audit of `prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md` through one narrow lens: **the live `grid-chunk-delta-v1` replay codec is what persistence uses, not the bench snapshot-delta codec**. Re-derived from the current tree on 2026-12-29, fixed seed `1`.

## Verdict

**Partially ready — the live persistence path really does encode with `grid-chunk-delta-v1` and the shared deterministic `encodeDelta`/`decodeDelta` codec, and a fixed-seed replay restores a byte-identical raster and matches the live checksum. But the persisted delta is redundant with the full base raster, the nightly checkpoint contains an empty delta, `encodeFieldDelta` has no live caller, session-resume never decodes deltas while the diagnostic replay path does, orientation shows no live grid or snapshot layers before the first tick, and there is no year-scale evidence that the persisted codec round-trips.**

- **Works:** `persistGridSnapshots` (`snapshot-storage.writeSnapshotImpl` ← `commitPhase` ← `commitSessionPhase` ← every phase resolution) stores `kind: 'grid-chunk-delta-v1'` for all 18 layers over the sorted dirty chunks, with per-chunk `chunkLens` for 2-D edge chunks; `encodeChunkSlices` feeds the packed vector through the shared `encodeDelta`, so the bench delta is *inside* the field delta rather than a separate path; `decodeFieldDelta` rejects sorted/range/geometry/payload corruption, leaves the base untouched, and reproduces the raster byte-for-byte; `restoreGridSnapshotsForReplay` restores a checksum matching `gridLiveChecksum` of the live session at an intra-day checkpoint (probe 02/04); `get_grid_status` exposes `snapshotId`, per-layer `layer`, `deltaChecksum` and `dirtyChunkIds` once a run store is attached.
- **Broken for an agent:** orientation — at tick 0, before acting, `get_grid_status` returns `snapshotId: 1` but `snapshotLayers: []` and `liveGrid: null` because the opening snapshot (`cli/commands/run.ts`) is written with no grid records, and no observation/briefing line exposes a snapshot id, checksum or replay path (`01-orientation.md`). The `bun run farmbench smoke --seed 1` path named in the prompt is a no-op clock smoke (`m0_noop_clock_smoke`) that runs no farm mechanics, so it cannot take a mid-season grid snapshot (`08-evidence-settlement.md`).
- **Redundant / mislabeled storage:** `persistGridSnapshots` keeps every cell of every base raster *and* adds a delta for every dirty chunk. Probe 02 measured `record_json` = 36,314,470 bytes against 11,649,600 bytes of raw Float32 base, with 2,912,400 delta cells duplicating cells already present in the base (`03-field-delta-encode.md`, F-02). The doc-comment "base rasters retained only for clean chunks" is not true.
- **Empty at the daily checkpoint:** Night clears the dirty bitset (`applyGridTickToState`), so every Night-committed snapshot persists 18 deltas with `gridChunks: []` and 0 delta cells (probe 02 STEP2). The latest snapshot an operator inspects at end of day carries no delta at all (`02-dirty-chunks.md`, F-03).
- **Two restore paths disagree:** `createSession` (`dispatcher.ts`) restores `gridSnapshots` through `restoreFieldGrid`, which reads only the base rasters and never decodes the deltas; only the diagnostic `restoreGridSnapshotsForReplay` overlays deltas. Today both agree because the base is full; if the base is ever pruned to clean chunks as documented, resume silently loses dirty cells (`04-field-delta-decode.md`, F-01).
- **Dead helper:** `encodeFieldDelta` (documented in `spatial-realism#Grid snapshots` and `spatial-internals#Delta encoding` as the replay encoder) has zero live callers in `src/` — only tests. Persistence calls `encodeRecordFieldDelta`; the grid tick never calls either (`03-field-delta-encode.md`, F-04).
- **Coarse dirty granularity:** one `DirtyChunks` bitset per `GridFieldEntry`, shared by all 18 layers, so every layer delta and every `get_grid_status` row repeats the same chunk list (`02-dirty-chunks.md`, F-06).
- **Not year-scale verified:** the committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) records only `finalHash` and economics — no grid checksum or delta stats — and the reference driver never opens a run store. No 365-day persisted-codec round-trip evidence exists (`08-evidence-settlement.md`, F-08).

## Evidence summary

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
