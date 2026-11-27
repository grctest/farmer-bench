# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year prove the persisted codec round-trips, or was only the other codec tested?

## Intended contract (docs)

`lat.md/validity-evidence.md#Baselines:7-11` and `README.md:5` say a fixed-seed 365-day reference result is reproducibility evidence. `lat.md/testing.md#Golden runs:19-23` says golden hashes pin whole-run identity. `lat.md/spatial-realism.md#Grid snapshots:25-29` promises exact raster restoration. The lens asks what the year actually proves about the persisted codec.

## What works

- A fixed `--seed 1` 365-day realism run completes deterministically: `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 5` → 1460 steps, `finalHash 07681afccc1a27ce5495562cff948694b87f568800ec2ba3ef86ac7b6e60950c`, `navCents 10710290`. The mandated `bun run farmbench smoke --seed 1` also passes, and `bun test tests/unit/engine/grid-tick-wiring.test.ts` is 17/17 green.
- Full-raster persistence and restore are covered in `tests/unit/persistence/run-store.test.ts:413-449` (write → `readLatestGridSnapshots` → restore session, checksums equal), and full-raster snapshot integrity in `tests/unit/engine/grid-tick-wiring.test.ts:389-413`.

## What is broken or missing for an AI agent

- **The mandated unit test passes for the wrong reason.** `grid-tick-wiring.test.ts:416-446` marks only **one** full chunk (`entry.dirty.clearAll(); entry.dirty.mark(0)`), so `encodeDelta`'s linear-offset assumption holds and the test never encounters a partial edge chunk or multiple chunks. It does not prove the codec works for a real grid: probe `p15-throw.ts` shows all three default LODs failing, and `p15-codec2.ts` shows 1712 lost cells at `cellM 5`. The test is false confidence for "byte-identical raster" claims.
- **No fixed-seed 365-day round-trip of the field codec exists.** There is no probe/test that (a) runs a seeded season, (b) persists a `grid-chunk-delta-v1` record, (c) stops and replays it, and (d) compares rasters + final hash. Replay does not restore grids (stage 7); the CLI run persists nothing (stage 7); persisted records are full rasters without a codec marker (stage 5).
- **What is actually tested is the other codec path**: `tests/unit/parallel-determinism.test.ts:91-95` and `scripts/bench/parallel-bench.ts:192-197` exercise `computeDirtyChunks`/`encodeDelta`/`decodeDelta` directly on synthetic linear arrays — the bench codec — not the persistence path. That is the "only the other codec tested" failure mode the lens warns about.
- **Settlement/NAV does not consume grid deltas.** `finalHash`/`navCents` come from `FarmState` state hashing; the grid record's `checksum` (`io.ts:71-75`) is stored separately in `grid_snapshot.record_json` and never compared to the run's final state hash. A lost chunk cannot change a score, settle cash, or raise an alert — it is advisory data.
- Profitability is explicitly out of scope and unresolved by the project itself (`README.md:3-7`), so no "profitable year" claim is made here.

## Fix

1. Replace/extend `grid-tick-wiring.test.ts:416-446` with a multi-chunk `--seed 1` case (at `cellM 1/5/10`) that asserts byte-identical decode over every dirty chunk, plus determinism across two encodes.
2. Add an integration test: seeded run → commit phase → assert stored row `codec_kind === 'grid-chunk-delta-v1'` → fresh session from `readLatestGridSnapshots` → equal grid checksums and equal final `stateHash` after resume.
3. Make the grid checksum part of run settlement evidence (manifest/replay verification) so a mismatch fails verification instead of being inert.

## Evidence citations

`tests/unit/engine/grid-tick-wiring.test.ts:389-413,416-446`; `tests/unit/persistence/run-store.test.ts:413-449`; `tests/unit/parallel-determinism.test.ts:91-95`; `scripts/bench/parallel-bench.ts:192-197`; `src/farmbench/engine/spatial/io.ts#snapshotGrid:41-76`; probes `p15-codec2.ts`, `p15-throw.ts`, 365-day realism run; `README.md:3-7`; `lat.md/validity-evidence.md#Baselines:7-11`; `lat.md/testing.md#Golden runs:19-23`; `lat.md/spatial-realism.md#Grid snapshots:25-29`.
