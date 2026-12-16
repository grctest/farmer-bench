# Findings and fixes - realism_v1 deep-detail farmer

## 1. MEDIUM - Live 1 m-grid Night tick is documented far above its nominal performance budget

- Evidence: `lat.md/validity.md#Calibration and performance` states the live 1 m Night tick was measured on the order of two seconds against the 50 ms tick budget in `src/farmbench/validity/performance.ts#PERFORMANCE_BUDGETS`; `liveGridTickReport` is an optional diagnostic that does not change the budget.
- Impact: sustained full-season realism use is slow; the budget is a provisional guardrail, not an achieved time.
- Fix: keep the budget honest by recording the measured p50/p95 in the committed baseline and either raise the documented budget with a rationale or optimize `applyGridTickToState` (dirty-chunk scoping already exists). Do not silently call 50 ms achieved.

## 2. LOW - Several realism kernels are allocated/seeded/snapshotted but never advanced by default

- Evidence: `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` advances reserved layers only when `reservedRasterKernelsEnabled(state.runConfig)` is true (line 1511); that flag has no live caller outside run-config (grep). `polygonCoverageMaskingEnabled`/`coverageGeometryFromFieldEnabled` are likewise not passed by any live `advanceWorkOrder` caller (`lat.md/spatial-internals.md#Coverage masks`).
- Impact: the "1 m grid truth" is real for N/P/K/moisture/compaction/quality, but emergence, GDD, spray deposit, weed seedbank and damage rasters are inert unless a run opts in - a reachability gap, documented but easy to overstate.
- Fix: either enable the reserved kernels in a named scenario/validity harness (so they are exercised) or state in the prompt-facing docs exactly which layers are live by default. Add a coverage assertion that every allocated layer is either advanced or explicitly listed as reserved.

## 3. LOW - Parity and resample helpers have no live caller

- Evidence: `src/farmbench/engine/spatial/parallel/pool.ts#verifyNightCloseParity`, `spatial/layers.ts#resampleFieldGridToCellM` are exported but unused in `engine/` or `scripts/` (`lat.md/spatial-internals.md#Shards and reference close`, `#Level of detail`).
- Impact: parity is proven by tests/bench, not by the live tick; a regression in live sharding would not be caught by the helper itself.
- Fix: either wire `verifyNightCloseParity` into the opt-in `shardParityCheckEnabled` path (it already emits notices) or tag both helpers `@intentional-unwrapped` with the reason.

## 4. INFO - LOD defaults keep 1 m at the default cap

- Evidence: `DEFAULT_MAX_GRID_MB` 256 vs `estimateGridMB = cells x layers x 4 / 1_048_576`; a 1 m grid fits, so downgrades only happen under memory pressure and always warn (`lat.md/spatial-internals.md#Level of detail`).
- No fix needed; recorded so a downgrade is not mistaken for a silent fidelity loss.

## Checks that held

- `realism_v1` is forced; no ruleset switch exists.
- Invalid cell size or livestock detail throws `RangeError`.
- `runTick` rejects a divergent system set and unknown/duplicate/out-of-order systems.
- Zone writes are atomic; coverage invariants reject unsorted/overlapping runs; caps fall back explicitly.
- `zoneFactor` composes to the legacy whole-field multiplier and re-commits are no-ops.
- Individual tables are capped with sentinel fallback and deterministic stream addressing.
- Grid snapshot records are hash-verified on read and bound to the newest state snapshot.
- Same seed + ruleset is deterministic by construction (seed-addressed draws, canonical hashing).
