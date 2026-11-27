# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the 1 m grid guarantee holds, or is the mechanic cosmetic?

## Intended contract (docs)

`lat.md/persistence-formats.md#Grid snapshots` (lines 31-35) says realism grid rasters persist beside state snapshots so replay restores exact truth. `lat.md/runner-internals.md#Concurrency and commit helpers` (line 53) names `snapshotSessionGrid` as the phase-commit grid capture. `lat.md/spatial-realism.md#Grid truth` (line 17) describes per-run worlds and `encodeFieldDelta`. `lat.md/scoring.md#NAV and outcomes` is the settlement source of truth.

## What works

- Grid snapshots are genuinely wired into persistence. `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-36` is called from `commitSessionPhase` (`:79`) and from `src/farmbench/season/attempt.ts:624,684`; `src/farmbench/persistence/run-store.ts#writeSnapshot:481-509` passes them to `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots`, which inserts into the `grid_snapshot` SQLite table with a record hash. `readLatestGridSnapshots` restores them into a new session's `gridWorld` (`dispatcher.ts:382-385`).
- A `--seed 1` probe produced a complete snapshot record: 1 field, `cellM:5` (forced-LOD case), `rows:162/cols:40`, 18 raster layers, digest `454b0a20`, and dirty bits — proving the record is real, bounded, and checksummed. `encodeFieldDelta`/`decodeFieldDelta` (`grid-tick.ts:999-1069`) implement dirty-chunk delta encoding for replay.
- The no-op fixed-seed year is reproducible evidence for the four-phase clock (`steps:1460`, `finalHash:8a648f99…`), and `get_grid_status` returns agent-visible moisture/checksum evidence after a tick.

## What is broken or missing for an AI agent

- **The full 1 m evidence run is not practical.** The 365-`advance_one_day` probe on the real 1 m field did not finish within 600 s (Section "Probe setup"), while 8 phases took 8.4 s. The persona therefore cannot produce a completed fixed-seed 1 m year through the public tool surface in a normal audit window; only the standard year completes, and it has no grid.
- **Grid truth is explicitly parallel, not settlement truth.** `src/farmbench/engine/spatial/grid-tick.ts:15-21` states: "Scalar `FieldState` (soil, stands, yields) is NEVER written — the grid is a parallel truth until consumers (§C/§E/§H) wire it in." A source-wide search for live raster readers finds only `observability.ts#liveGridSummary` (`get_grid_status`) and `parallel/rollup-cache.ts#zoneMean`, which is reached from the same observability path. No production yield, crop-quality, NAV, or scoring function reads a grid raster or `q_day` rollup. The 1 m grid therefore cannot change a decision or a score: it is cosmetic for settlement.
- **Night close on fallow fields does not produce `q_day` evidence.** `applyGridTickToState` (`:751-767`) clears dirty bits and reports `fieldQDay:1` without calling `closeDayCell` when there is no live crop stand; the persona's opening field is fallow, so even the quality-channel math is inert until a crop is planted.
- **No tool exposes snapshot/delta evidence to the agent.** `get_grid_status` shows a checksum but no snapshot id, record hash, or "grid ticks applied" count; the agent cannot verify from its tool surface that raster truth was actually persisted at each phase.

## Fix

1. Make grid truth settlement-relevant for realism runs: feed the Night `qDayByZone` rollup from `closeNightChunks` into `src/farmbench/engine/agronomy.ts`' per-zone quality/ yield path (and hence `scoreFarmRun`), so a 1 m pass can change NAV. If the product decision is to keep it parallel, say so explicitly in `Observation.grid` (`mode:'parallel-non-scoring'`) and in `lat.md/spatial-realism.md#Grid truth`.
2. Add a bounded agent-facing `grid_evidence` view (snapshot count, latest record hash, `gridTicksApplied`, last nightly close day) backed by `readLatestGridSnapshots`/`lastGridTickStats`, so the 1 m guarantee is auditable through tools.
3. Optimize the 1 m tick path (dirty-chunk budgeting / cached zone-cell lists reuse beyond Night) and add a fixed-seed 1 m performance budget so a full 365-day evidence run can complete in the harness.
4. Either close `q_day` for fallow fields at a neutral value with a recorded stat, or label `fieldQDay:1` as "no stand — not closed" in the tool output so an agent does not read it as evidence.

## Evidence citations

`src/farmbench/runner/session-commit.ts#snapshotSessionGrid:20-36`, `:79`; `src/farmbench/season/attempt.ts:624,684`; `src/farmbench/persistence/run-store.ts#writeSnapshot:481-509`; `src/farmbench/persistence/grid-snapshots.ts#persistGridSnapshots:8-33`; `src/farmbench/runner/dispatcher.ts:382-385`; `src/farmbench/engine/spatial/grid-tick.ts:15-21`, `#closeNightChunks:541-664`, `#encodeFieldDelta:999-1035`, `#decodeFieldDelta:1037-1069`; live-raster reader search: `src/farmbench/tools/registry/observability.ts:419-455`, `src/farmbench/engine/spatial/parallel/rollup-cache.ts:126`; `--seed 1` probe fields `season`, `snapshotEvidence`, and CLI `farmbench run --seed 1` (`steps:1460`).
