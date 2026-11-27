# Findings and fixes — the cell-weather farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` probe that produced the observed result. Probe commands and outputs are summarized in [README.md](README.md).

## Severity summary

| ID | Severity | Finding | Primary file/symbol | Evidence |
|---|---|---|---|---|
| F1 | Critical | Night close skipped for realism-zone crops | `grid-tick.ts#isCroppedField:370` | `s03-crop-close.ts`: zone crop corn, `qDayByZone {}` |
| F2 | High | Temp delta cancelled in thermal quality | `grid-tick.ts#updateDirtyChunks:500` | `s03-cell-symbols.ts`: hot/cold qDay `1`/`1` |
| F3 | High | `driftExposure01` has no consumer | `weather-field.ts#cellDelta:128` | `s03-cell-symbols.ts`: 40/1000 cells positive; grep: 0 consumers |
| F4 | High | Grid `qDay` never reaches crop/yield or settlement | `agronomy.ts#createAgronomySystem:1198` | grep: `field.qDay` read only by snapshot/hash; `s03-season.ts` zone advance |
| F5 | High | `qDayByZone` / `nutrientQByZone` / `lodDegraded` not agent-readable | `grid-tick.ts#lastGridTickStats:166` | `s03-season.ts`: no qDay/nutrient/lod in tools or observation |
| F6 | Medium | LOD downgrade notice unreachable via tools; `lodBriefingWarning`/`enforceLOD` unwired | `lod.ts#lodBriefingWarning:57`, `#enforceLOD:69` | `s03-lod-hail.ts`: notice only with direct tight-cap engine call |
| F7 | Medium | Seeded hail-day probability bypassed in live tick | `grid-tick.ts#updateDirtyChunks:409` | code chain + `s03-cell-symbols.ts` swath probe |
| F8 | Low | Published kernels `sprayDepositCell` / `qDayForCell` have no live caller | `kernels.ts#sprayDepositCell:200`, `spatial-nutrients-spray-health.ts#qDayForCell:1113` | grep across `src/`: declarations only |

---

## F1 — Critical: Night close never runs for realism-zone crops, so the per-cell quality path is dormant all season

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#isCroppedField:370-373` returns true only when `field.cropStand !== undefined && field.cropStand.stage !== 'failed'`. The Night branch of `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:725-768` calls `closeNightChunks` only for that predicate; otherwise line 752 does `entry.dirty.clearAll()` and pushes a stat row with `qDayByZone: {}`, `nutrientQByZone: {}`, `fieldQDay: 1`.

**Live-caller chain:** `src/farmbench/engine/tick.ts#runTick` → `src/farmbench/engine/systems.ts#createStandardSystems` → `src/farmbench/engine/agronomy.ts#createAgronomySystem` (tail at line 1273) → `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:673` → `#isCroppedField:370` → (skipped) `#closeNightChunks:541`. Planting writes the stand elsewhere: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` → `src/farmbench/engine/scheduler/index.ts#runScheduler:472,1229` → `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90` → `src/farmbench/engine/crop-zones.ts#plantZone:394` → `field.zones[].cropStand` (see `src/farmbench/engine/state/realism-contracts.ts:33`).

**`--seed 1` probe:** `s03-crop-close.ts` (realism_v1, `plant_field` with and without `zoneId`) → `fieldCropStand false`, `zone crop [{"id":"Z-01","crop":"corn"}]`, night stats `{"phase":"night","qDayByZone":{},"nutrientQByZone":{},"fieldQDay":1}`. `s03-season.ts` after 324 phases (day 82, plant order `complete`) → still `fieldCropStand false` and `qDayByZone {}`.

**Impact:** the documented grid truth (`lat.md/spatial-realism.md#Grid truth`, `lat.md/spatial-internals.md#Cell kernels`) claims Night closes `q_day = prod Q_c^s_c` per cell. In the shipped realism run that close never executes, the running-day quality accumulators written by `updateDirtyChunks:506-526` are never zeroed, and dirty bits are cleared without a close. The thermal and hail values computed from cell weather never become a daily quality outcome.

**Fix:** (1) change `isCroppedField` to also return true when any `field.zones?.[].cropStand` exists with a non-failed stage; (2) derive `cropId` and `baseTempC` for `updateDirtyChunks` from that zone stand so `gddTick` is nonzero (today `stand = field.cropStand` is null → `cropId: null` → `gddTick 0` at line 481); (3) on the fallow branch at line 752, also zero `runningDayQ`, `tickWeight` and the thermal fallback arrays so stale samples cannot leak into a later close; (4) add a regression test that a `plant_field`-driven realism season produces a non-empty `qDayByZone` on the first Night after planting.

---

## F2 — High: the temp delta reaches GDD weighting but is mathematically cancelled out of thermal quality

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:480-505`: `gddTick` is derived from `cellInputs.tMinC/tMaxC` (which carry `delta.tempDeltaC` via `cellWeatherInputs`), but `accumulateQualityTick` is called with the constant `thermalQuality: 1` at line 500. `src/farmbench/engine/spatial/kernels.ts#accumulateQualityTick:247-259` adds `1 * gddTick` to `running.thermal` and `gddTick` to `weight.thermal`; `#closeDayCell:291-297` then computes the thermal mean as `sum / thermalW`, so the channel mean is identically `1` for every cell regardless of the delta.

**Live-caller chain:** `src/farmbench/engine/spatial/grid-tick.ts#cellDelta:429` → `#cellWeatherInputs:439` → gddTick `:480` → `#accumulateQualityTick:497` → (Night, if F1 were fixed) `#closeNightChunks:625` → `#closeDayCell:270`.

**`--seed 1` probe:** `s03-cell-symbols.ts`: `CELLINPUTS hot {"precipMm":22,"tMinC":10.5,"tMaxC":25.5}` vs `cold {"precipMm":18,"tMinC":9.5,"tMaxC":24.5}`; `THERMAL tempDelta effect on qDay when all other channels=1 1 1 equal? true`. `s03-lod-hail.ts` live tick with no crop stand: `thermalWeight 0` for both hail/no-hail runs.

**Impact:** `lat.md/weather.md#Field weather` and `lat.md/spatial-internals.md#Cell kernels` promise per-cell temperature variation feeds thermal quality and GDD-weighted `q_day`. The live tick only changes a weight that divides itself; the temperature delta is unobservable in any crop quality outcome. `cellWeatherInputs` therefore has a working precip effect but an inert temp effect.

**Fix:** (1) compute a per-cell `thermalQuality` from `cellInputs` (e.g. a frost/heat stress factor around the crop optimum, using `tMinC`/`tMaxC` already on hand) and pass it at line 500 instead of the literal `1`; keep the GDD weight for thermal time; (2) when the zone stand supplies `cropId`/`baseTempC` (F1), derive the stress band from that crop; (3) add a probe/test asserting two cells with different `tempDeltaC` yield different thermal means.

---

## F3 — High: `driftExposure01` is advisory-only; spray outcomes use field-level wind instead

**File/symbol:** `src/farmbench/engine/spatial/weather-field.ts#cellDelta:120-132` computes `driftExposure01` and returns it in `CellWeatherDelta` (declared at `:43`). `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:429-526` reads only `precipFactor`, `tempDeltaC` (via `cellInputs`) and `hailSwath01`; it never reads `delta.driftExposure01`. A `src/`-wide grep for `driftExposure01` returns only three hits, all inside `weather-field.ts` (`:43`, `:128`, `:132`).

**Live-caller chain that does price spray drift (different data):** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:578-605` → `fieldWeather` → `src/farmbench/engine/weather.ts#driftSetbackDistanceM` / `#driftDepositionFactor`; `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints:230-274` uses the same field-level wind helpers. Neither consumes a grid cell value.

**`--seed 1` probe:** `s03-cell-symbols.ts`: `DRIFT produced per cell 40 of 1000 max 1.000` — the mask is real and varied, but no code reads it. `s03-season.ts`: `get_grid_status` output has no `drift` key.

**Impact:** `lat.md/weather.md#Field weather` states "Hail and drift damage feed crop and spray outcomes." The per-cell drift half of that claim is false: the seeded drift mask is dead data. An agent cannot act on cell-local drift exposure through any tool or settlement path.

**Fix:** (1) in `updateDirtyChunks`, feed `delta.driftExposure01` into `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200` with a per-cell rate/nozzle input, and apply its `damage` to the physical (or pest) quality channel; (2) surface the per-cell drift mask through `get_grid_status` (F5); (3) if pricing is intentionally out of scope, delete the field and its docs claim instead of publishing an unconsumed value. Do not describe convective rain correlation as creating field-local storms — `src/farmbench/engine/calibrated-weather.ts#convectiveRainCorrelation:243` is used by `src/farmbench/engine/weather.ts#fieldWeather:610` only as a distance-decay multiplier on a field's precip factor.

---

## F4 — High: grid `q_day` has no consumer in crop development, yield or settlement

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:625-663` writes `entry.field.qDay[cellIndex]` and rolls it into `qDayByZone`; `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1147` computes the zone/field means. A `src/`-wide grep shows `field.qDay` read only by `src/farmbench/engine/spatial/io.ts:65,119,207` (snapshot/restore/bench) and `src/farmbench/engine/spatial/layers.ts:290` (byte estimate) — never by `agronomy.ts`, `yield.ts` or `scoring.ts`.

**Live-caller chain for crop development (which ignores the grid):** `src/farmbench/engine/agronomy.ts#createAgronomySystem:1189-1215` → `src/farmbench/engine/crop-zones.ts#advanceAllZones:1207`, fed by field-level `fieldWeather(...):1198-1204` with `tMinC`/`tMaxC`/`gddScale`, not by any grid value. `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState` runs after that at `agronomy.ts:1273` and writes only the parallel raster truth.

**`--seed 1` probe:** `s03-crop-close.ts`: after `plant_field`, `zones[0].cropStand.cropId === 'corn'` and the night stat still reports `fieldQDay 1`; `s03-season.ts`: observation and `get_field_status` contain no `qDay` anywhere.

**Impact:** even after F1 is fixed, the per-cell weather quality index would only feed snapshots and hashes. `lat.md/spatial-realism.md#Grid truth` calls the grid "truth"; for crop outcome it is a parallel, unconsumed record. This is the central agentic-readiness question of the lens: the live path is real at the raster layer but cannot change a decision or a harvest outcome.

**Fix:** (1) pass `qDayByZone` into `advanceAllZones` (e.g. as a per-zone quality multiplier on the zone stand's daily quality ledger) so per-cell weather changes zone development; (2) alternatively roll `fieldQDay` into the field stress factors in `src/farmbench/engine/yield.ts#harvestedYield`; (3) add a regression test that changing only a cell weather seed changes a zoned field's harvested quality/NAV.

---

## F5 — High: the computed per-cell outcomes are not exposed on any agent-facing read

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GridFieldStats:147-160` declares `qDayByZone`, `nutrientQByZone`, `lodDegraded`, `fieldQDay`, `checksum`; `#lastGridTickStats:165-168` is the only accessor. A `src/`-wide grep finds no caller of `lastGridTickStats` outside its declaration. `src/farmbench/tools/registry/observability.ts#liveGridSummary:412-447` returns only `{cellM, checksum, moistureMm, zoneMoistureMm}`, and `#getGridStatus:450-538` adds grid geometry, active orders and dirty zones — no quality or LOD fields. `src/farmbench/engine/observe.ts#buildObservation:847-848` publishes notices but no grid/quality keys.

**Live-caller chain:** `applyGridTickToState:825` sets the module-local `lastStats` → nobody reads it; `invokeTool(session,'get_grid_status')` → `#getGridStatus:450` → `#liveGridSummary:412` → `gridMoistureMean` only.

**`--seed 1` probe:** `s03-season.ts`: `OPENING obs keys with grid/lod/qday []`; `TOOL get_grid_status after ... exposes qDay? false exposes nutrientQ? false exposes drift? false exposes lod? false`; `get_field_status qDay? false`; `OBS qDay in observation? false nutrientQ in observation? false`. The probe read `qDayByZone` only by directly importing `lastGridTickStats()` — not something an agent can call.

**Impact:** `lat.md/spatial-realism.md#Parallel determinism and caching` and `lat.md/tool-catalog.md#Info, compliance, and systems` imply spatial readers surface grid truth. The agent can see moisture and geometry, but not the per-cell weather *outcomes* (quality, nutrient divergence, LOD degradation). It cannot verify or react to the very effect this audit is about.

**Fix:** extend `#liveGridSummary` to include `qDayByZone`, `nutrientQByZone`, `fieldQDay`, `lodDegraded` and `lodWarning` from `lastGridTickStats()` (or a world-keyed stats accessor), keyed by `fieldId`; add the same compact block to `buildObservation` behind realism gating; cap payload size via the existing `paginate` helper.

---

## F6 — Medium: the LOD downgrade notice is unreachable through the public tool surface, and its named helpers are unwired

**File/symbol:** `src/farmbench/engine/spatial/grid-tick.ts#GRID_LOD_NOTICE_CODE:122` is appended at `:703-716` only when `ensureFieldGrid` (`:286-349`) receives a tight enough `maxGridMB`. `maxGridMB` appears only in `grid-tick.ts`, `lod.ts` and `systems.ts` — no tool, run-config field or CLI flag sets it; `createSession` hard-wires `createGridWorld()` without a cap. `src/farmbench/engine/spatial/parallel/lod.ts#lodBriefingWarning:57` and `#enforceLOD:69` have no callers outside `lod.ts` (the only hit is `lod.ts:75`); the live path uses `#decideLOD:83` directly, which sets `warning` inline at `:110-112`.

**Live-caller chain:** dispatcher `createSession` → `createGridWorld` → systems → agronomy tail `:1273` → `applyGridTickToState:673` (uses `DEFAULT_MAX_GRID_MB = 256` at `:680`) → `ensureFieldGrid:304` `decideLOD`. No caller supplies `maxGridMB`.

**`--seed 1` probe:** `s03-lod-hail.ts`: default cap `{"cellM":1,"estMB":16.66,"degraded":false,"warning":null}` for opening field F-001 (200 m × 809 m); only a direct `applyGridTickToState(..., {maxGridMB: 0.0001, world})` produced `GRID_LOD_DOWNGRADE` with `lodDegraded [true]`. `s03-season.ts`: dispatcher season notices never contain that code.

**Impact:** `lat.md/spatial-internals.md#Level of detail` says "lodBriefingWarning surfaces downgrades to the agent" and `lat.md/spatial-realism.md#Grid truth` says a downgrade always appends a visible notice. Under the shipped tool surface neither can happen for realistic fields at the 256 MB default — the guarantee is vacuous for the agent.

**Fix:** (1) expose `maxGridMB` through `runConfig`/`createRun` and thread it into `createSession` → systems → grid tick, or call `#enforceLOD` from `ensureFieldGrid` and publish its `briefingWarning`; (2) include `lodDegraded`/`lodWarning` in the grid read (F5); (3) add a dispatcher-level probe/test that a low-cap run emits `GRID_LOD_DOWNGRADE` in `buildObservation.notices`.

---

## F7 — Medium: the seeded hail-day probability is bypassed by the live tick

**File/symbol:** `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay:64-88` documents "A hail day is drawn once per field/day (salt 40)" and uses `hailProbability` at `:75` to decide `active`. Its only production caller, `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:409-414`, passes `input.hailActive ? 1 : 0`, where `input.hailActive` comes from `isEventActive(state.events, 'hail', clock.ticks)` at `:776`/`:798`. The seeded roll therefore never decides activation in production; only the swath geometry (centre/width/peak, salts 41–43) remains seeded.

**Live-caller chain:** `runTick` → agronomy tail `:1273` → `applyGridTickToState:673` → `updateDirtyChunks:385` → `hailSwathForDay:409` (with forced 0/1) → `cellDelta:429` → `physicalQuality` at `:502`.

**`--seed 1` probe:** `s03-cell-symbols.ts` called `hailSwathForDay('1','F-PROBE',100,1)` → `{"centreU":0.411,"halfWidthU":0.0594,"peak":0.886,"active":true}` with band cols `35..46` contiguous; `s03-lod-hail.ts` confirmed an active event drives the physical debit (`161800` → `160312.753`). No production path supplies a probability other than 0 or 1.

**Impact:** the documented per-field seeded hail draw is dead in the live path; hail occurrence is owned by the event system instead. This is a semantics/documentation mismatch that can mislead an agent reasoning about field-local hail risk from the weather helper.

**Fix:** (1) either pass a real probability derived from the event severity/weather into `hailSwathForDay` and let its seeded roll gate activation, or (2) change the helper signature/docs so `active` is caller-provided and remove the unused salt-40 roll; (3) state explicitly which system is authoritative for hail occurrence in `lat.md/weather.md#Field weather`. Do not duplicate the field-level hail path in `agronomy.ts:892-926` unless the two are unified.

---

## F8 — Low: published per-cell helpers have no live callers

**File/symbol:** `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell:200-207` (deposit/damage kernel) and `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1113` (per-cell quality fold) are exported with no production callers; a `src/`-wide grep finds only their declarations (plus a doc comment for `sprayDepositCell`). `lodBriefingWarning`/`enforceLOD` are covered in F6.

**Live-caller chain:** none. Contrast the helpers that *are* live: `cellDelta` ← `grid-tick.ts:429`, `cellWeatherInputs` ← `grid-tick.ts:439`, `hailSwathForDay` ← `grid-tick.ts:409`, `waterCellTick` ← `grid-tick.ts:446`, `accumulateQualityTick` ← `grid-tick.ts:497`, `closeDayCell` ← `grid-tick.ts:625`, `qDayRollup` ← `grid-tick.ts:652`.

**`--seed 1` probe:** grep evidence above; `s03-cell-symbols.ts` had to import `accumulateQualityTick`/`closeDayCell` directly because no tool exposes the fold.

**Impact:** `lat.md/spatial-internals.md#Cell kernels` and `#Cell nutrient and spray health` present these as part of the implemented kernel contract. Published-but-unused helpers invite agents and maintainers to assume behavior that is not wired.

**Fix:** wire `sprayDepositCell` into `updateDirtyChunks` as described in F3, route `closeNightChunks` through `qDayForCell` instead of its local `closeDayCell` arithmetic (or document why the two differ), and remove any helper that remains unused from the public surface.

---

## Verified non-findings (promise kept / premise corrected)

- **`cellWeatherInputs` is NOT unwired.** Both the prompt's suspected seam and any claim that the helper is docs/test-only are false in the current tree: `src/farmbench/engine/spatial/grid-tick.ts:104` imports it and `:439` calls it inline in `updateDirtyChunks`, converting `dayPrecipMm/4`, `tMinC`, `tMaxC` with the cell delta into the values actually fed to `waterCellTick` and the GDD computation. Probe `s03-cell-symbols.ts` shows its outputs change with the delta. The audit finding is about what those values *do* (F2, F4), not whether the helper is called.
- **Determinism holds.** `cellDelta` draws from the `weather` stream addressed by seed/day/phase/chunk/cell salt; two identical calls return byte-identical deltas, and two independent `--seed 1` dispatcher seasons reach the same grid checksum (`9af15619`).
- **Moisture writes are real.** `updateDirtyChunks:446-455` writes `waterCellTick(...).waterMm` into `layers.moistureMm`; the dispatcher probe watched `zoneMoistureMm` move from `131.63` to `153.95` across days.
- **Hail reaches physical quality in the live M/A/E tick.** The physical accumulator dropped from `161800` to `160312.753` when a hail event was active; `s03-cell-symbols.ts` shows the peak cell's `physicalQuality 0.581` and `qDay 0.9471` vs `1.0` without hail. The gap is that the Night close (F1) and crop consumer (F4) are missing.
- **`standard` is a true no-op.** `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled:217-222` returns false when `rulesetId === 'standard'` or no field carries both `gridRef` and `zones`; `applyGridTickToState:679` returns the input state by reference. This audit does not claim grid behavior under `standard`.
