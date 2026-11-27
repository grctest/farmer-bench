# Findings and fixes — rollup-cache coherence

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` probe showing the observed result, or both. Probe commands and full outputs are indexed in [README.md](README.md). `src/`, `tests/`, and `lat.md/` were not modified by this audit.

---

## F1 — Critical: Night close skips zone-planted fields, so `qDayRollup` never sees real cells

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:370-373` tests only `field.cropStand !== undefined && field.cropStand.stage !== 'failed'`; `#applyGridTickToState:725-768` branches on it at Night and, when false, calls `entry.dirty.clearAll()` with `qDayByZone: {}`, `fieldQDay: 1`, `dirtyClosed: 0` instead of `#closeNightChunks:541-664` (which calls `qDayRollup` at line 652).

**Live-caller chain:** `src/farmbench/engine/agronomy.ts#createAgronomySystem.run:1277` → `applyGridTickToState` → `isCroppedField`. Crop truth for a gridded field lives in `zone.cropStand` (written by `plant_field` work orders via the zone commit path), while `field.cropStand` stays undefined. The helper that could bridge this, `src/farmbench/engine/crop-zones.ts#fieldRollupCropId:959-972`, has no caller in the gate.

**`--seed 1` probe:** `season-probe.ts` over 1460 phases — `NIGHT_Q_COUNT 365 nonzeroClosed 0`, `NIGHT_Q_DISTINCT_FIELD [1]`, every sample `{"fieldQDay":1,"byZone":{},"closed":0}`. `plant-path-probe.ts` — zone and field planting both leave `field.cropStand: null`; after 40 phases the zone stand is `emergence` while `closedSum: 0`, `byZoneNights: 0`. `phase-detail-probe.ts` — `dirtyBefore: 2` each phase but `dirtyClosed: 0` each night.

**Impact:** the literal promise of the lens ("dirty tick invalidation lets cell changes reach field quality") fails at the producer: no Night in a seeded realism season ever computes a real zone or field quality. Version bumps are real but guard a value that is never produced.

**Fix:** change `isCroppedField` to `field.cropStand !== undefined || fieldRollupCropId(field.zones ?? []) !== null` (import the existing `crop-zones.ts` helper); pass `field.zones` into `closeNightChunks` for zoned fields; add a `--seed 1` regression asserting a cropped zoned field produces a non-empty `byZone` and `dirtyClosed > 0` at Night.

---

## F2 — Critical: `qDayRollup` output has no production consumer; quality cannot reach NAV

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` returns `{ byZone, field }`; `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:652-663` pushes them into the module-local `lastStats` via `#lastGridTickStats:163-168`.

**Live-caller chain:** `closeNightChunks` → `lastStats` → `lastGridTickStats`. The only references to `lastGridTickStats` outside `grid-tick.ts` are `tests/unit/engine/grid-tick-wiring.test.ts` and `tests/unit/engine/realism-materialization.test.ts`. `grep` for `qDay|fieldQDay|qDayByZone|cropQuality` in `src/farmbench/engine/scoring.ts`, `realism/zone-nav.ts`, and `observe.ts` returns no matches. `computeNav` (`scoring.ts:477`, zone path at `:719`) values zone stands through `zone-nav.ts#zoneCropValues:19-58`, whose quality input is `zone.cropStand.cumulativeQuality` from `agronomy.ts:1089` — not from the Night cell rollup.

**`--seed 1` probe:** `season-probe.ts` — `OBS_QDAY 0 of 13`, `ZONE_STAND quality:1`, NAV `20725169 → 10802071` with no quality attribution; `LASTGRIDSTATS_NIGHT` all `fieldQDay:1`.

**Impact:** even after F1 is fixed, a cell quality change would remain invisible to the agent and to NAV. The advisory-only rollup is exactly the "metric that cannot change a decision" the prompt treats as a finding.

**Fix:** persist `fieldQDay`/`qDayByZone` into a bounded state field (e.g., `field.cropQuality.fieldQDay`, `zone.cropStand.qDay`), surface it in `buildObservation`, `get_field_status`, and `get_nav_breakdown`, and apply it as a quality multiplier in `computeNav`/`zoneCropValues` (or delete the seam and correct `lat.md/spatial-internals.md#Cell nutrient and spray health`). Add a seeded contrast probe asserting NAV moves when quality changes.

---

## F3 — High: operator telemetry reports a different cache than the tools read

**File/symbol:** `src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry:524-553` line 551 calls `rollupCacheStats(globalRollupCache)`; `#invokeToolCore:1308-1318` line 1317 passes `rollupCache: session.gridWorld.rollupCache` into tool context; `observability.ts#liveGridSummary:412-448` calls `cachedZoneMean(context.rollupCache, ...)`.

**Live-caller chain:** `src/farmbench/season/attempt.ts:581` → `sessionOperatorTelemetry` → global cache; dispatcher → `ToolInvocationContext.rollupCache` → `cachedZoneMean` → world cache. The two objects share no entries or version.

**`--seed 1` probe:** after 1460 ticks, `CACHE_WORLD {"version":1095,"bumps":1095}`, `CACHE_GLOBAL {"version":1,"bumps":1}`, `TELEMETRY_ROLLUP {"version":1,"bumps":1}`; in the interactive probe the world cache reached version 12 while telemetry stayed at 0.

**Impact:** published attempt telemetry carries false cache evidence. An auditor checking "did invalidation happen?" from telemetry sees 1 bump instead of 1095.

**Fix:** give `sessionOperatorTelemetry` access to the session and call `rollupCacheStats(session.gridWorld.rollupCache)`; remove `globalRollupCache` from the telemetry import (`dispatcher.ts:42`) and add a probe asserting telemetry equals world-cache stats after a forced dirty tick.

---

## F4 — High: the named cache-warming tool does not warm the cache, and no tool exposes cache state

**File/symbol:** `src/farmbench/tools/registry/observability.ts#getFieldStatus:111-280` handler signature `invoke: (state, args)` (line 120) — no context, no `liveGridSummary`. The only cached reader is `#getGridStatus:450-537` (invoke line 459, `liveGridSummary` call line 510) via `#liveGridSummary:412-448` (`cachedZoneMean` at 433 on layer `'moistureMm'` at 436). `src/farmbench/engine/observe.ts#buildObservation` has no `rollupCache`/quality field.

**Live-caller chain:** dispatcher → `get_field_status` → scalar field rows only; dispatcher → `get_grid_status` → `liveGridSummary` → `cachedZoneMean` → world cache. `rollupCacheStats` reaches only `sessionOperatorTelemetry` (F3).

**`--seed 1` probe:** `TOOL get_field_status ... liveGrid? false zoneMoisture? false version? false`; its cache snapshot is byte-identical before and after. `get_grid_status` shows `liveGrid` with `zoneMoistureMm` only, no version/bumps/hits/misses; `OBS_MENTIONS {"qDay":false,"rollup":false,"zoneMoisture":false}`.

**Impact:** the documented persona step ("warm a zone mean with `get_field_status` ... see cache version and bumps before `end_phase`") cannot be performed. A stale mean would be invisible in a seeded run.

**Fix:** pass `context` into `getFieldStatus.invoke` and include `liveGridSummary(field, context)` plus `rollupCacheStats(context.rollupCache)` per row; add a read-only `get_rollup_coherence` tool returning world-cache stats and `qDayByZone`; add a `spatialQuality`/`rollupCache` block to `buildObservation`; update `lat.md` tool descriptions to name the real cached reader.

---

## F5 — High: zone commits invalidate the global cache, not the per-run memo

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#notifyZoneCommits:168-172` calls `markRollupDirty(globalRollupCache, ...)`; `src/farmbench/engine/scheduler/index.ts:484` calls `notifyZoneCommits(committedZones)`; `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:529-532` calls `markRollupDirty(input.world?.rollupCache ?? globalRollupCache, 'grid-tick:${fieldId}')`.

**Live-caller chain:** scheduler advance loop → `notifyZoneCommits` → global cache; agronomy tick → `applyGridTickToState` → world cache. `#globalRollupCache:161` is process-wide, while `createGridWorld` (`grid-tick.ts:185-189`) creates a fresh cache per session.

**`--seed 1` probe:** after `plant_field` commits one zone, `CACHE_GLOBAL {version:1, lastBumpReason:'zone-commits:1'}` while the world cache's `lastBumpReason` remains `'grid-tick:F-001'`; by season end global version 1 vs world version 1095.

**Impact:** a zone commit cannot invalidate the memo that `get_grid_status` reads. The single coherent invalidation path is the grid tick; the documented scheduler hook is disconnected from the live reader.

**Fix:** change the signature to `notifyZoneCommits(cache: RollupCache, committedZoneCount: number)` and pass `session.gridWorld.rollupCache` from the scheduler (or remove the global singleton and route all producers through the world cache). Assert in a probe that a zone commit bumps the same cache object the tools read.

---

## F6 — Medium: the cached layer is moisture, not quality; acres-weighted cached rollup is unused

**File/symbol:** `src/farmbench/tools/registry/observability.ts#liveGridSummary:430-440` caches only `'moistureMm'` via `cachedZoneMean`; `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:136-153` is the acres-weighted cached field rollup; `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` computes quality outside the cache.

**Live-caller chain:** `cachedFieldRollup` is referenced only by `tests/unit/parallel-rollup-cache.test.ts:91,102`. No production path calls it. The live acres-weighted rollup is `qDayRollup` in `closeNightChunks:652`, which never touches the cache.

**`--seed 1` probe:** warm/hit counters move only for `zoneMoistureMm` (`139.379 → 139.379 → 139.054 after mutation`); no tool payload contains a quality mean; `LASTGRIDSTATS` quality stays `1` with empty `byZone`.

**Impact:** even perfect memo coherence cannot mask or reveal a quality change, because no cached entry represents quality. The docs' "zone means ... field rollup" language conflates a moisture memo with a quality rollup.

**Fix:** add a `qDay` layer to `FieldGrid`/`LAYER_NAMES` (or cache `qDayRollup` results under the same version key) and route `liveGridSummary` and the field rollup through it; either call `cachedFieldRollup` from the Night close or remove it and document `qDayRollup` as the single rollup.

---

## F7 — Medium: the prescribed bench probe cannot detect a cache-coherence regression

**File/symbol:** `scripts/bench/parallel-bench.ts:14-35` imports RNG, kernels, LOD, pool, shards, snapshot-delta and `parallel-workers.ts`, but never imports `engine/spatial/parallel/rollup-cache.ts`. Its result object (`:333-375`) reports determinism, per-worker timings, profile, scaling, LOD and budgets — no `hits`/`misses`/`bumps`.

**Live-caller chain:** `package.json` bench script → `parallel-bench.ts` → shards/kernels/delta/LOD only. No call into `cachedZoneMean`/`markRollupDirty`.

**`--seed 1` probe:** `bun scripts/bench/parallel-bench.ts --seed 1 --ticks 2` → `determinism ... identical: true`, `realism p95 0.392ms <= 500` — a clean pass that says nothing about the memo under audit. Note the workspace lacks `realism/bench/`; the run was performed from the mirrored tree at `/tmp/opencode/probe-spatial-16/mirror`.

**Impact:** the only prescribed performance/determinism probe passes even if invalidation is completely removed, giving false assurance about this lens.

**Fix:** add a cache section to the bench (create cache → warm → hit → mutate + `markRollupDirty` → re-read → assert equality with fresh `zoneMean`) and fail under `--budget` if hits/misses/bumps are wrong; write the counters into `bench.json`.

---

## F8 — Low: `fieldRollupCropId` is an orphan at the crop gate

**File/symbol:** `src/farmbench/engine/crop-zones.ts#fieldRollupCropId:959-972` derives a field crop from zone stands/crop IDs; its only callers are `isHeterogeneousField` (`:975-987`) and `tests/unit/engine/crop-zones.test.ts:149`.

**Live-caller chain:** crop-zones internal helper + test only; `grid-tick.ts#isCroppedField:370-373` does not call it, which is the direct cause of F1.

**`--seed 1` probe:** `plant-path-probe.ts` reports `field.cropStand null` while `zone.cropStand` advances, despite a homogeneous single-crop zone — the exact case `fieldRollupCropId` would resolve to `'corn'`.

**Impact:** a published zone→field rollup exists but cannot influence the Night gate, so the gate is blind to realism crop truth.

**Fix:** use it in the F1 fix; add a unit test that `isCroppedField`-equivalent gating is true for a single-crop zoned field, and keep the legacy field-level path for `standard`.

---

## F9 — Low: batch rollback clears memo entries without bumping the version

**File/symbol:** `src/farmbench/runner/session-snapshot.ts#restoreSessionMutable:136` calls `session.gridWorld.rollupCache.entries.clear()` directly instead of `markRollupDirty`.

**Live-caller chain:** `invokeBatch` rollback → `restoreSessionMutable` → direct `Map.clear`; `rollup-cache.ts#markRollupDirty:69-75` is the API that would record `bumps` and `lastBumpReason`.

**`--seed 1` probe:** no invalidation from rollback appears in any cache counter; the interactive probe's world cache shows only `grid-tick:` bump reasons and telemetry (F3) shows only `zone-commits:1`. Correctness is preserved because cleared entries force recompute, but the audit trail is not.

**Impact:** telemetry under-reports invalidations after a transactional batch failure, weakening the evidence this audit is asked to produce.

**Fix:** replace the direct clear with `markRollupDirty(session.gridWorld.rollupCache, 'batch-rollback')` and assert a `bumps` increment in a batch-rollback test.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Night close gates on `field.cropStand`; zone-planted fields never enter it — 365/365 seed-1 nights have `fieldQDay: 1`, empty `byZone` |
| F2 | Critical | `qDayRollup` output reaches only `lastGridTickStats` (tests); no observation/NAV path consumes field quality |
| F3 | High | Telemetry reads `globalRollupCache` (version 1) while tools read the world cache (version 1095) |
| F4 | High | `get_field_status` does not warm the cache; no tool or observation exposes version/bumps/quality |
| F5 | High | `notifyZoneCommits` bumps the global cache, so zone commits do not invalidate the per-run memo |
| F6 | Medium | Cached layer is `moistureMm`; `cachedFieldRollup` has no production caller and quality bypasses the memo |
| F7 | Medium | `parallel-bench.ts` never imports the rollup cache; its determinism pass is blind to coherence regressions |
| F8 | Low | `fieldRollupCropId` is unused by the Night crop gate, the direct cause of F1 |
| F9 | Low | Batch rollback clears entries directly, bypassing version/bump accounting |
