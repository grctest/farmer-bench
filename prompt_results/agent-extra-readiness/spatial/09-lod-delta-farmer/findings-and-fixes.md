# Findings and fixes — LOD-delta farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. Probe outputs are summarized in [README.md](README.md). This audit is scoped to LOD coarsening: "bounded, warned, and keeps dirty-chunk delays replayable."

---

## F1 — Critical: `decideLOD` silently exceeds `maxGridMB` at the 10 m rung

**File/symbol:** `src/farmbench/engine/spatial/parallel/lod.ts#decideLOD:83-117` — line 103 accepts `estMB <= maxGridMB || cellM === 10`; line 104 sets `degraded = cellM !== requestedCellM`. When the requested rung is already 10 m and even 10 m exceeds the cap, the function returns the oversized grid with `degraded:false` and `warning:null`.

**Live-caller chain:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-349` (line 304) → `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:673-828` (line 693) → tail of `src/farmbench/engine/agronomy.ts#createAgronomySystem` (line 1273) → `src/farmbench/engine/tick.ts#runTick`. `lod.ts#enforceLOD:69-80` is test-only and cannot detect the case (its throw needs `degraded && warning === null`).

**`--seed 1` probe:** `s09-lod-helpers.ts` → `topOfLadder_noCap`: `{base1mCells: 400000000, requestedCellM: 10, maxGridMB: 256, cellM: 10, estMB: 411.987, degraded: false, estMBoverCap: true, warning: null}`; `enforce_and_briefing` covers only the 1 m→5 m case.

**Impact:** `lat.md/spatial-internals.md#Level of detail:27-29` ("prevent unbounded memory use") and `lod.ts:4-6` ("ALWAYS emit a briefing warning — never silent") are false at exactly the rung where the cap is least likely to be met. The agent believes its grid is bounded when it is not.

**Fix:** at `lod.ts:103-112`, keep the ladder but compute `degraded = cellM !== requestedCellM || estMB > maxGridMB`; for the 10 m fallback emit a warning `LOD guard: even cellM 10m estimates X MB > maxGridMB Y MB; memory cap cannot be honored`. Add a regression test asserting `degraded === true`, `warning !== null`, and `enforceLOD(...).mustWarn === true` for the 400 M-cell input.

---

## F2 — High: the LOD warning is one-shot, evicted from the observation window, and absent from `get_grid_status`

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:703-716` emits the `GRID_LOD_DOWNGRADE` notice once (`entry.lodWarned = true` at line 704); `src/farmbench/engine/observe-views.ts:3,1022-1023` keeps only the last `MAX_OBSERVED_NOTICES = 100`; `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-448` returns `cellM`, `checksum`, `moistureMm`, `zoneMoistureMm` — no warning.

**Live-caller chain:** `applyGridTickToState:703-716` → `{...state, notices:[...]}` at `:827` → `createAgronomySystem` (`agronomy.ts:1273`) → `runTick`; `buildObservation` ← `invokeTool('get_observation')` / `providers/prompt.ts#buildDayPrompt`; `get_grid_status` ← `observabilityToolEntries` ← `TOOL_REGISTRY` ← dispatcher.

**`--seed 1` probe:** `s09-warning-reach.ts` — on an oversized field the warning *does* appear (`obsNoticeHasCodeAndMessage: true`) but `getGridStatus.exposesWarning: false` while `grid.cellM: 1` and `liveGrid.cellM: 5`. Durability block: 121 notices → `obsNoticeCount: 100`, `lodStillVisible: false`.

**Impact:** an agent that does not read its briefing on the downgrade day permanently loses the explanation; the tool that reports two conflicting `cellM` values gives no reason. `lat.md/spatial-internals.md#Level of detail`'s "non-null downgrade warning" is not durable.

**Fix:** add a `lod` slice (`requestedCellM`, `enforcedCellM`, `estMB`, `degraded`, `warning`) to `src/farmbench/engine/observe.ts#buildObservation` sourced from `gridEntryFor`, add `lodWarning`/`degraded` to `liveGridSummary`, and drop the `lodWarned` one-shot gate once the durable view exists.

---

## F3 — High: the documented field-level replay delta is broken and has no live caller

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#encodeFieldDelta:1000-1035` (line 1024) packs only dirty-chunk cells then calls `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#encodeDelta:48-91`, whose line 58 treats ids as full-grid linear offsets (`curr.length - id * chunkCells` goes negative). `#decodeFieldDelta:1038-1069` is its unused partner.

**Live-caller chain:** none in `src/` or `scripts/`. Caller matrix: `encodeFieldDelta`/`decodeFieldDelta` appear only at their definitions (`grid-tick.ts:1000,1038`) and in `tests/unit/engine/grid-tick-wiring.test.ts:430,434`. `src/farmbench/runner/session-commit.ts#snapshotSessionGrid:21-35` calls `snapshotFieldGrid` (full rasters) instead.

**`--seed 1` probe:** `s09-delta-codec.ts` on a freshly allocated `F-001` grid → `encodeFieldDelta: {ok:false, error:"RangeError: length cannot be negative"}`.

**Impact:** `lat.md/spatial-realism.md#Grid truth:17` names this helper the field-level replay delta encoder, but it cannot produce a record and no production path calls it. "Coarsened deltas cannot drift between runs" is untestable via the documented helper.

**Fix:** add `encodePackedDelta(packed, chunkLens)` in `snapshot-delta.ts` (no `id * chunkCells` indexing), or pass the full layer plus translated linear ids to `encodeDelta`; wire the fixed wrapper into `session-commit.ts#snapshotSessionGrid`; add a byte-identical-twice regression test and update `lat.md/spatial-realism.md#Grid truth`.

---

## F4 — High: `computeDirtyChunks`, `encodeDelta`, and `decodeDelta` are not on a live replay path

**File/symbol:** `src/farmbench/engine/spatial/parallel/snapshot-delta.ts#computeDirtyChunks:21-45`, `#encodeDelta:48-91`, `#decodeDelta:94-124`.

**Live-caller chain:** `computeDirtyChunks` — only `scripts/bench/parallel-bench.ts:192,195` and `tests/unit/parallel-determinism.test.ts:91`. `encodeDelta`/`decodeDelta` — only the broken `grid-tick.ts#encodeFieldDelta:1024` / `#decodeFieldDelta:1050` (F3, themselves uncalled), plus the same bench/test. Production dirty discovery uses the `DirtyChunks` bitset (`grid-tick.ts:327-328,770-778`), not a diff; snapshots persist full rasters (`snapshotFieldGrid:914-927`).

**`--seed 1` probe:** the codec itself is sound — `s09-delta-codec.ts` → `computeDirtyChunks: {dirty:[1,5,9], sorted:true, complete:true}`, `encodeDelta: {checksum:'ef39b997', deterministicAcrossCalls:true, unsortedInputStillSorted:true}`, `roundTrip: {bitIdentical:true, cleanChunksUntouched:true, tamperRejected:'RangeError: delta checksum mismatch'}`. The caller matrix shows none of this reaches production.

**Impact:** `lat.md/spatial-internals.md#Delta encoding:33-35` describes a dirty-chunk delta pipeline for snapshots and replay; on every shipped path it is advisory. An agent cannot ask which chunks changed since a delayed point or emit a delta.

**Fix:** compute dirty ids from the previous snapshot's layers inside `src/farmbench/runner/session-commit.ts#snapshotSessionGrid` and store the encoded delta beside the full raster; add a read-only `get_grid_dirty_chunks` tool in `observabilityToolEntries`; or amend the docs to say the live path is bitset-based and the codec is utility-only.

---

## F5 — Medium: the named warning/enforcement helpers have no production caller

**File/symbol:** `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57-59`, `#enforceLOD:69-80`, and `src/farmbench/engine/spatial/grid-tick.ts#gridMemoryMBForEstimate:890-893`.

**Live-caller chain:** `lodBriefingWarning` is called only by `enforceLOD:75` and `tests/unit/parallel-rollup-cache.test.ts:129,153`; `enforceLOD` only at `parallel-rollup-cache.test.ts:118,133,150`; `gridMemoryMBForEstimate` has zero callers anywhere. The real warning path uses `entry.lodWarning` directly (`grid-tick.ts:703-716`), so `lodBriefingWarning`'s documented "embedded verbatim" role is unfulfilled by the helper itself.

**`--seed 1` probe:** caller matrix (`probes/s09-caller-matrix.txt`) shows only test/bench hits; `s09-warning-reach.ts` confirms the warning reaches observation through the notice, not through the named helper.

**Impact:** a source-reading agent trusts `lat.md/spatial-internals.md#Level of detail` and follows a helper that no runtime path uses; `gridMemoryMBForEstimate` cannot answer "how many MB would this grid use?"

**Fix:** call `enforceLOD` once at scenario build in `ensureFieldGrid` (`grid-tick.ts:297-309`) and use `lodBriefingWarning(decision)` instead of `decision.warning` at `:703`; expose `gridMemoryMBForEstimate` through `get_lod_status` (F2 fix).

---

## F6 — Medium: enforced `cellM` is not written back to `gridRef`, so state and observation disagree

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#ensureFieldGrid:286-349` allocates with `decision.cellM` (line 323) but never updates `field.gridRef`; `field.gridRef` is built with the *requested* cellM at `src/farmbench/engine/scenario.ts#buildGridRefForField:267-294` (called from `#attachRealismZonesToField:232-253`). `src/farmbench/tools/registry/observability.ts:344-394` publishes `gridRef.cellM`, while `#liveGridSummary:442-447` publishes the live entry's cellM.

**Live-caller chain:** `createRun` → `buildStartingState` → `attachRealismZonesToField` → `buildGridRefForField`; later `runTick` → agronomy → `applyGridTickToState:693` → `ensureFieldGrid` (coarsens) → no state write-back. Observation reads both values: `get_zone_status` (stale) and `get_grid_status` (live).

**`--seed 1` probe:** `s09-warning-reach.ts` oversized case → `gridRefCellM: 1`, `getGridStatus.gridCellM: 1`, `getGridStatus.liveCellM: 5`, `finalStatsSample.cellM: 5`.

**Impact:** canonical state reports a resolution the raster does not use; `get_zone_status` also derives `totalCells` from the stale `gridRef` (`observability.ts:351-354`), so zone paging is sized for the pre-coarsening grid. An agent cannot trust the resolution field it reads from state.

**Fix:** when `decision.cellM !== field.gridRef.cellM`, return the updated geometry from `ensureFieldGrid` and have `applyGridTickToState` write a new `gridRef` (with recomputed `widthCells`/`heightCells`) onto the field; ensure the snapshot record stores the enforced value (stage 7 fix) and add a probe asserting `gridRef.cellM === liveGrid.cellM` after a downgrade.

---

## F7 — Medium: the LOD guard is unreachable under shipped geometry, so a 365-day seed-1 run yields no evidence

**File/symbol:** `src/farmbench/engine/scenario.ts:420-425` fixes the only realism field at 200 m × 809 m; `src/farmbench/engine/run-config.ts#REALISM_SPATIAL:54-58` defaults `cellM: 1`; `DEFAULT_MAX_GRID_MB = 256` (`lod.ts:34`). 200×809×27×4 / 1,048,576 = 16.66 MB, ~15× below the cap. No tool exposes `maxGridMB` or field resizing.

**Live-caller chain:** `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 1|10` → `runRunCommand` → `runDispatcherNoopYears` → `runTick` → `applyGridTickToState` → `ensureFieldGrid` → `decideLOD` (always non-degraded).

**`--seed 1` probe:** `s09-season-evidence.ts` full-year c10 → `lodNoticeSeenInState: 0`, `sampledTicksWithDegradedStats: 0`, `lodVisibleInEndObservation: false`, final hash `f4f66a3b…`; CLI `bun run farmbench run --seed 1 --ruleset realism_v1 --cellM 10` → 1460 steps, same hash, no LOD keys. `s09-lod-helpers.ts` shows the default field at 16.665 MB. The 1 m CLI run did not complete in 580 s, so the resolution that might plausibly pressure memory is impractical to play.

**Impact:** `lat.md/spatial-internals.md#Level of detail` describes a guard a persona can never trigger through the public surface; stage 8's "observable evidence" is absent.

**Fix:** add `--max-grid-mb <n>` to `farmbench run` and pass it into `SessionOptions`/`applyGridTickToState`, and add a scenario-library entry with a field large enough to cross 256 MB at 1 m; document a seed-1 probe that observes the downgrade and the bounded ladder.

---

## F8 — Low: the memory projection undercounts two Float32Arrays per cell

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_ESTIMATE_LAYERS:118-119` = 18 + 6 + 3 = 27, but `ensureFieldGrid:342-343` additionally allocates `thermalUnweighted` and `thermalCount`, and `src/farmbench/engine/spatial/layers.ts#allocFieldGrid:97-129` allocates 27 arrays. Actual per-cell arrays = 29.

**Live-caller chain:** `ensureFieldGrid:304-309` → `decideLOD` → `estimateGridMB(cells, GRID_ESTIMATE_LAYERS)`; allocation at `:319-325` and `:342-343`. Every LOD decision uses the 27-layer projection.

**`--seed 1` probe:** `s09-memory-accounting.ts` → `{cells:161800, arraysAllocated:29, actualAllocatedMB:17.899, estimateViaGRID_ESTIMATE_LAYERS_MB:16.665, ratio:1.0741}`.

**Impact:** a decision just under 256 MB actually allocates ~275 MB, so `lat.md/design-decisions.md#Resource discipline`'s bound is optimistic by ~7.4%.

**Fix:** define a single `GRID_CELL_ARRAYS` constant shared by `allocFieldGrid` and `GRID_ESTIMATE_LAYERS` (set it to 29), and assert in a test that `estimateGridMB(cells, GRID_ESTIMATE_LAYERS)` equals the summed `byteLength` of all per-cell arrays on a fresh entry.

---

## F9 — Low: LOD/delta helpers are absent from the public API manifest and tool schemas

**File/symbol:** `src/farmbench/public/**` and `src/farmbench/index.ts` export no LOD or delta helper (grep found only unrelated `lodgingStress`); `src/farmbench/api-manifest.json` contains no `decideLOD`, `encodeDelta`, `lodBriefingWarning`, `GRID_LOD`, or `decodeDelta`; `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` has no `maxGridMB`/`cellM`-override key for an LOD tool.

**Live-caller chain:** `src/farmbench/index.ts` → `public/*` barrels → `api-manifest.json`; no LOD symbol crosses the barrel. `get_grid_status` is the only grid-related read a provider can call, and it has no LOD argument (`observability.ts:450-519`).

**`--seed 1` probe:** public-barrel grep and `api-manifest.json` grep returned no LOD/delta symbols; `s09-warning-reach.ts` `toolRegistryLODTools` = `['get_grid_status','get_memory','pay_estimated_tax','update_memory','report_grid_outage']` (no LOD tool).

**Impact:** an agent using only the documented public surface cannot even attempt the LOD/delta operations the docs describe.

**Fix:** re-export the LOD/delta types and functions from the appropriate `src/farmbench/public/engine-*.ts` barrel, regenerate `api-manifest.json` (`bun run api:manifest`), and add `get_lod_status` / `get_grid_dirty_chunks` tool schemas (including `maxGridMB`) to `observabilityToolEntries` and `input-schema-fallbacks.ts`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | `decideLOD` silently returns 412 MB at `cellM 10` with `degraded:false`/`warning:null`; cap breach is unwarned |
| F2 | High | LOD warning is one-shot, evicted after 100 notices, and missing from `get_grid_status` (stale `cellM 1` vs live `5`) |
| F3 | High | `encodeFieldDelta` throws `RangeError: length cannot be negative` and has zero callers |
| F4 | High | `computeDirtyChunks`/`encodeDelta`/`decodeDelta` are bench/test-only; no production replay path uses deltas |
| F5 | Medium | `lodBriefingWarning`, `enforceLOD`, `gridMemoryMBForEstimate` have no live production callers |
| F6 | Medium | Enforced `cellM` is not written back to `gridRef`; state/observation disagree and zone paging is stale |
| F7 | Medium | Default field is 16.66 MB, so the guard never triggers; seed-1 365-day run shows zero LOD evidence |
| F8 | Low | Memory estimate counts 27 arrays but 29 are allocated (17.899 MB actual vs 16.665 MB estimated) |
| F9 | Low | No LOD/delta symbols in public barrels, API manifest, or tool schemas |
