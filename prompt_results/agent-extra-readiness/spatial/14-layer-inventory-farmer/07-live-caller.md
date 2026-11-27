# Stage 7 — Live callers

**Verdict: FAIL.** The allocator, hasher and snapshot helpers are live, but most named layers and one documented delta helper have no live consumer.

**Source-verified chains.**

- `LAYER_NAMES` (`src/farmbench/engine/spatial/layers.ts:36`) live callers: `allocFieldGrid` (`:106`), `readCell` (`:170`), `gridMemoryBytes` (`:285`), `io.snapshotGrid`/`restoreGrid` (`io.ts:47,102,125`), `grid-tick.ts` hash map at `:221,421,454`, and `GRID_ESTIMATE_LAYERS` (`:121`). `readCell`, `gridMemoryBytes`, `fieldMean`, `resampleLayer`, `zoneMean` and `fieldRollup` are published diagnostics with **no** live engine caller outside tests/bench.
- `QUALITY_CHANNELS` (`:23`) live callers: `allocFieldGrid` (`:116`), `gridMemoryBytes` (`:287`), `io.snapshotGrid`/`restoreGrid` (`io.ts:51,111`), `GRID_ESTIMATE_LAYERS` (`grid-tick.ts:121`).
- **Dead layers (source-verified, zero live reads/writes outside alloc/hash/persist):** `ph`, `organicMatterPct`, `emergence01`, `gddAccum`, `sprayDeposit`, `weedSeedbank01`, `damage01`, `qWater`, `qNutrient`, `qThermal`, `qPest`, `qPhysical`, `qManagement`. `compaction01` is read once (`grid-tick.ts:589`) but never advanced. `qWater…qManagement` are superseded by the separate `qDay` array closed at `:761`.
- `gridLiveChecksum` (`grid-tick.ts:209`) has one live caller: `sessionSpatialTelemetry` (`src/farmbench/runner/session-commit.ts:45-58`), which feeds operator telemetry — **not** the agent-facing `get_grid_status`.
- `cachedZoneMean` (`parallel/rollup-cache.ts:133`) has one live caller: `liveGridSummary` (`tools/registry/grid.ts:60`). `cachedFieldRollup` (`:163`) has none outside tests.
- `computeDirtyChunks` (`parallel/snapshot-delta.ts:21`) has no live `src/` caller; only `scripts/bench/parallel-bench.ts:198-201` and tests.
- `assertFairnessSettings` is referenced only in `scripts/unused-exports-baseline.json:227` (see validity/02).

**Runtime-probed.** `qWaterAllZero: true` on a freshly allocated world; non-moisture hash change detected; `computeDirtyChunks` live-caller conclusion is from full-repo grep.

**Agent impact.** "Declared but never advanced or read" is the central defect: a published helper with no caller cannot affect a decision, and a dead layer cannot become evidence.

**Fix.** Wire or retire each dead layer/helper (F-14-01) and add a `check-unused-exports`-style gate or test that requires every `LAYER_NAMES` entry to have at least one mutating caller.
