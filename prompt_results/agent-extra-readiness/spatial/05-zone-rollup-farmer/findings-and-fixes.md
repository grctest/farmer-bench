# Findings and fixes — cell → zone → field quality → NAV

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe that produced the observed result. Probe outputs are summarized in [README.md](README.md); scripts are in [probes/](probes/).

---

## F1 — Critical: tool-planted zone stands carry no `valuation`, so zonal crop value never reaches NAV

**File/symbol:** `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:19-58` filters zone stands on `zone.cropStand.valuation !== undefined` (lines 32-37). `src/farmbench/engine/crop-zones.ts#plantZone:394-445` builds the stand with `createCropStand(...)` at lines 432-445 and never passes `valuation`; `src/farmbench/engine/crop-zone-commit.ts` only reads it at line 233. `src/farmbench/engine/zone-observability.ts:151-152` documents "Stands without valuation terms (never produced by the planting tools)".

**Live-caller chain (proves the reader is load-bearing):** `scoring.ts#defaultPricers.cropValues:88` → `#cropAssetValues:713-742` (calls `zoneCropValues` at 719) → `#computeNav:355,477` → `#scoreFarmRun:596,610,614` (also `facade.ts:305`, `finance/lending-night.ts:120,136`).

**`--seed 1` probe:** two zoned `plant_field` orders (4 ac + 36 ac) completed and both stands reached `stage:"mature"`, yet `zoneCropValues → null`, `get_nav_breakdown.growingCrops: 0`, `zones: []`, NAV 21,134,000 → 10,680,767. Injecting a valid `valuation` into the same stands gave `zoneCropValues {growing:3693175}` and NAV 10,680,767 → 14,373,942 (+3,693,175, exactly the growing value).

**Impact:** the documented rule "zone stands are the finer truth when present" is false on every production planting path; a zone-heavy farm books zero standing-crop NAV and the agent cannot see or manage zonal crop value.

**Fix:** in `crop-zone-commit.ts` plant branch (~180-215), construct `valuation` exactly as `src/farmbench/engine/crop-completion.ts:664-674` does (kind, catalog reference price, `PROVISIONAL_HARVEST_COST_RATE`, cuts/life/establishment terms) and pass it through `ZonePlantInput` into `crop-zones.ts#plantZone`, spreading it into `createCropStand`. Add a seed-1 assertion that `zoneCropValues` is non-null after `plant_field`, `get_nav_breakdown.zonesTotal > 0`, and the growing bucket equals the sum of per-zone lines.

---

## F2 — Critical: the grid Night close treats a zoned field as fallow, so `qDayRollup` runs on 0 of 365 nights

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:371-373` returns true only for `field.cropStand !== undefined && stage !== 'failed'`. The Night branch `#applyGridTickToState:725-750` calls `closeNightChunks` only when that holds; otherwise `751-766` clears dirty bits and emits `qDayByZone: {}, fieldQDay: 1`. Zoned planting creates `zone.cropStand` but no field-level stand.

**Live-caller chain (proves the gate is in the tick):** `agronomy.ts:1448` → `grid-tick.ts#applyGridTickToState:673` → `#closeNightChunks:541` → `#qDayRollup:652`. The chain exists in source but the gate diverts every zoned field away from it.

**`--seed 1` probe:** 1460-tick season with two planted uneven zones → `NIGHT STATS count 365 nonzeroClosed 0`; all night entries `{fieldQDay:1, qDayByZone:{}, dirtyClosed:0}`. Forcing a field-level stand and calling the same Night close gave `dirtyClosed: 2` and populated `qDayByZone`, confirming the gate is the only blocker.

**Impact:** the entire cell→zone quality rollup is unreachable for the exact fields the persona manages; no cell-quality change can affect any reported value.

**Fix:** make `isCroppedField` return true when any `field.zones[].cropStand` is live, and have `closeNightChunks` aggregate over those zones; add a seeded assertion that a planted zoned field closes at least one dirty chunk during a 365-day season.

---

## F3 — High: even when `qDayRollup` runs, its result is diagnostic-only with no state, scoring or tool consumer

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GridFieldStats:146-160` is documented "tests + bench harness; never persisted"; `#lastStats:163` is module-global; `#lastGridTickStats:166` has no caller in `src/` (caller census). `closeNightChunks` writes `qDayByZone`/`fieldQDay` only into those stats at `746-748`. `agronomy.ts#advanceAllZones:1382-1389` advances zone stands from weather/GDD, never from q_day; `scoring.ts#computeNav:355` never reads q_day.

**`--seed 1` probe:** `OBS qDay mentions 0 of 13`; `get_field_status`, `get_nav_breakdown`, `get_grid_status`, `get_management_zones` all reported `qDay? false`/`scalars? false` after a planted season; forced close populated stats but no tool output changed.

**Impact:** the mechanic cannot change a decision. It is a harness diagnostic presented in the docs as part of the live quality chain.

**Fix:** add a bounded, invariant-checked per-zone q_day/field-quality seam to farm state, write it at Night close, consume it in `advanceAllZones` and `growingCropValueCents`, and publish it through `buildObservation`/`get_grid_status`. Delete `lastStats`-only reporting or mark it explicitly as a debug mirror of the persisted values.

---

## F4 — High: zone means are plain arithmetic means of cells, not worked-area weighted

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147-1171` computes each zone mean as `cells.reduce(sum)/cells.length` (1158-1162); its input has no worked-area field and it never references `src/farmbench/engine/spatial/coverage.ts#workedFraction`, which `lat.md/spatial-internals.md#Coverage masks` says "measures worked area for roll-ups". The field mean is correctly acres-weighted (1164-1169).

**`--seed 1` probe:** `{Z-SMALL:[1,1,1,1]@10ac, Z-LARGE:[0,0,0,0]@90ac}` → `{byZone:{SMALL:1,LARGE:0}, field:0.1}`; plain arithmetic mean of all eight cells would be `0.5`. Field-level weighting is correct; within-zone weighting is absent.

**Impact:** partial passes are scored as full coverage; a high-quality worked strip can be diluted by unworked cells (or vice versa), which is exactly the weighting error the lens targets.

**Fix:** extend `qDayRollup` input with per-cell worked fractions from `workedFraction`/the work-order coverage mask and compute `Σ(q×worked)/Σworked` per zone, with the arithmetic mean only as a documented fallback; pass the mask from `grid-tick.ts#closeNightChunks:643-652`.

---

## F5 — High: `qDayForCell` is a published helper with no live caller; the tick uses a duplicate implementation

**File/symbol:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113-1139` has zero callers in `src/` (only `tests/unit/engine/spatial-nutrients-spray-health.test.ts:32,398,480`). The live per-cell close is `src/farmbench/engine/spatial/kernels.ts#closeDayCell:270-301` via `grid-tick.ts:625`.

**`--seed 1` probe:** direct calls gave `all1=1`, `water0=0`, `water0.5=0.8908987181403393`, `neg/pest-clamp=0`, so the helper is bounded but inert; caller census shows it never runs in a season.

**Impact:** `lat.md/spatial-internals.md#Cell nutrient and spray health` points agents at a function that does not execute; two copies of the geometric blend can drift independently.

**Fix:** make `closeDayCell` delegate to `qDayForCell` with `DEFAULT_SENSITIVITIES` and the closed channel means, or delete the helper and repoint the doc anchor. Add a parity test that both paths agree for identical inputs.

---

## F6 — Medium: `rollupZoneScalars`/`describeFieldZones` have no live caller, so the acreage-weighted scalar rollup is unreachable

**File/symbol:** `src/farmbench/engine/field-zones.ts#rollupZoneScalars:245-287` is called only by `#describeFieldZones:450-488` (line 477); `describeFieldZones` has no caller in `src/`. The real `get_zones` action (`src/farmbench/tools/registry/advanced-systems.ts#managementZonesTool:1518-1584`) uses `describeManagementZoneSeam` and never publishes `scalars`.

**`--seed 1` probe:** uneven zones returned `rollupZoneScalars {weedSeedbank:0.1, pestLevel:0.1, progress.plant:10}` (vs arithmetic `0.5`/`50` — the math is correct), but `get_management_zones` data keys were `fields,zones,total,nextCursor` with `scalars? false`.

**Impact:** the one correctly acreage-weighted helper in this lens is dead code; agents read unweighted or absent scalar progress.

**Fix:** call `describeFieldZones` in `managementZonesTool` and include its `scalars` object in the response; add a seed-1 assertion that the 4 ac/36 ac case reports `progress.plant = 10` through the dispatcher.

---

## F7 — Medium: the cached field-rollup and detailed-NAV wrappers have no live caller

**File/symbol:** `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedFieldRollup:136-153` (the acres-weighted `fieldRollup` path) has no caller; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` has no `src/` caller (tests only). `src/farmbench/tools/registry/observability.ts#getNavBreakdown:881` calls `computeDetailedNav` directly.

**Live-caller contrast:** `createRollupCache` and `cachedZoneMean` *are* live (`grid-tick.ts:186`, `observability.ts:441`, `scheduler/index.ts:484`), and `--seed 1` probe `get_grid_status.liveGrid.zoneMoistureMm {Z-SMALL:94.91…, Z-LARGE:94.93…}` confirms the memo path works and does not change math. Only the field-rollup wrapper is dead.

**Impact:** `lat.md/spatial-realism.md#Parallel determinism and caching` describes a cached acres-weighted rollup that no production reader uses, and the documented NAV wrapper is bypassed.

**Fix:** route `get_grid_status` through `cachedFieldRollup` for a cached field-quality/moisture rollup, and route `getNavBreakdown` through `detailedNavSync`; otherwise delete both wrappers and update the doc anchors.

---

## F8 — Low: orientation exposes no field/zone quality and an empty zonal NAV view

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:777` publishes field-level soil/water/GDD only (`fields[0] = {id,acres,trafficable,soilWaterMm,soilTemperatureC,gddAccrued,soilNitrateKgHa}`); no `qDay`/`zones` key. `src/farmbench/engine/zone-observability.ts#zoneGrowingLines:135-177` emits no lines when zone stands lack valuation.

**`--seed 1` probe:** `OBS keys` contained no zone/quality slice; `get_nav_breakdown.zones: []`; `get_zone_detail` and `get_management_zones` return acreage and stage but no quality. Argument exposure is fine (`input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:264-290` includes `zoneId`), so this is a data gap, not a reachability gap.

**Impact:** even a correct rollup would not be visible to a text-only agent before it acts.

**Fix:** add a compact `zones` slice to `buildObservation` (id, acres, share, stage, GDD, quality, NAV contribution) and publish `fieldQDay`/`qDayByZone` once F3 lands.

---

## F9 — Low: dead `total` computation in `rollupZoneScalars`

**File/symbol:** `src/farmbench/engine/field-zones.ts#rollupZoneScalars:248,279` computes `const total = zoneAcresTotal(zones)` and discards it via `void total`, while the actual denominators are per-scalar local `acres` sums (254-260, 270-277).

**Impact:** cosmetic dead code that obscures which acreage denominator is authoritative during review of a correctness-critical rollup.

**Fix:** delete both lines, or use `total` consistently as the denominator and add a comment explaining the choice.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Tool-planted zone stands lack `valuation`; `zoneCropValues` is null, zonal growing NAV = 0 (+3,693,175c when injected) |
| F2 | Critical | `isCroppedField` ignores zone stands; `qDayRollup` executes on 0/365 nights in a zoned season |
| F3 | High | `qDayRollup` output lives only in `lastGridTickStats` diagnostics; no state/scoring/tool consumer |
| F4 | High | Zone means are arithmetic cell means; `workedFraction` not used despite the coverage doc |
| F5 | High | `qDayForCell` has no live caller; tick uses duplicate `closeDayCell` |
| F6 | Medium | `rollupZoneScalars`/`describeFieldZones` unreachable; `scalars` absent from `get_management_zones` |
| F7 | Medium | `cachedFieldRollup` and `detailedNavSync` have no live callers |
| F8 | Low | No field/zone quality in observation; zonal NAV view empty |
| F9 | Low | Dead `total`/`void total` in `rollupZoneScalars` |
