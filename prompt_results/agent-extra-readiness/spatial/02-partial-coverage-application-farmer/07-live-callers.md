# Stage 7 — Live callers

**Question:** are the four deposit helpers and their siblings reached from a tool-driven
work order, or only from tests?

**Docs read:** `lat.md/spatial-internals.md#Cell nutrient and spray health`,
`lat.md/engine-support.md#Zone commits and spatial health`,
`lat.md/simulation.md#Tick ordering`, `lat.md/tools.md#Dispatcher sessions`.

## Caller ledger (source-verified)

| Helper (`src/farmbench/engine/spatial-nutrients-spray-health.ts`) | Live caller chain | Status |
|---|---|---|
| `applyFertilizerToZones` (:519) | `crop-zone-commit.ts:1413` ← `applyZoneDECommit` ← `scheduler/index.ts:1167,2661` ← `runTick` | **Live**, but `workedFraction` is `1`/absent (see 02–03) |
| `applyManureToZones` (:1003) | `crop-zone-commit.ts:195` ← `applyPenManureZoneSpread` ← `applyZoneDECommit` ← `scheduler/index.ts:1167,2661` | **Live**, setback advisory |
| `applySprayToZones` (:811) | `crop-zone-commit.ts:1445` ← same chain | **Live**, no `windMs` passed |
| `applyLimeToZones` (:1121) | `crop-zone-commit.ts:1376` ← same chain | **Live** |
| `sprayDamageForDeposit` (:671) | `applySprayToZones:740` and `crop-operations.ts#applySprayWorkOrder:1177` | **Live** on both paths |
| `spreadPestZoneToZone` (:1233) | `crop-zone-commit.ts#applySpilloverProducer:1762,1771` ← every D/E commit | **Live**, additive |
| `coverageCappedRate` (:488) | internal to the three appliers; only called with `undefined` or `1` on live paths | **Live but inert** |
| `sprayDriftTransport` (:600) | `grid-tick.ts:536` (zone-delta raster) and `applySprayToZones:828` (only if caller supplies `windMs` — never on live zone path) | **Live (grid only)** |
| `qDayRollup` (:1203) | `grid-tick.ts:1482` | **Live** |
| `burnFactorsForSoil` (:250) | `crop-nutrients.ts:284`, `spatial/kernels.ts:160`, `grid-tick.ts:1277` | **Live** |
| `spatialNutrientSprayThresholdTable` (:110) | `src/_elysia/app/src/sessions/observation.ts:5166` (dashboard read) | **Live/advisory** |
| `bufferMaskBlocked` (:991) | none in `src/farmbench`; only `tests/unit/engine/spatial-nutrients-spray-health.test.ts:334–336` | **Test-only defect** |
| `applyCropNutrientUptakeToCell` (:310) | none (math duplicated in `spatial/kernels.ts#nutrientCellTick`) | **No live caller** |
| `nutrientQualityByZone` (:429) | none | **No live caller** |
| `cellSoilAfterWeather` (:443) | none | **No live caller** |
| `waterloggingFactorForCell` / `waterloggingFactorForSoilCell` / `waterStressForCell` (:451/465/475) | none in `src/farmbench` | **No live caller** |
| `zoneLabelCheck` (:933) | none; name appears only in `tools/input-schema-fallbacks.json` | **No live caller** |
| `qDayForCell` (:1169) | none (rolled by `grid-tick.ts#closeNightChunks` using its own fold) | **No live caller** |
| `isRowCropId` (:1257) | none | **No live caller** |
| `coverage.ts#workedFraction` (:156) | `scheduler/work-orders.ts:1272` (mask cross-check), `spatial/io.ts:256` | **Live, non-settling for rate** |
| `weather-field.ts#standardCellWeatherFor` (:372) | none; advisory by `src/farmbench/validity/authority-map.ts:112–117` | **Advisory/test-only** |

## How the live chain is wired

- `engine/tick.ts#CANONICAL_SYSTEM_ORDER` runs the scheduler before agronomy, and
  `engine/facade.ts#endPhase` drives `runTick` at each phase (`lat.md/simulation.md#Tick ordering`).
- `engine/scheduler/index.ts#runScheduler` advances a work order, detects newly completed
  zones with `work-orders.ts#newlyCompletedZones` (:1363–1373), calls
  `applyZoneCompletion` and then `applyZoneDECommit` once per zone (`:1140–1177`).
- At whole-order completion, unzoned D/E orders on zoned fields fan out through a second
  `applyZoneDECommit` call (`:2657–2669`); zoned D/E orders skip the legacy whole-field
  completion (`:2674–2679`) so effects are not double-applied.
- `crop-zone-commit.ts#writeZonePlots` persists plot truth and logs (`:1608–1665`), and
  `queueZoneRasterDeltas` forwards deltas to the grid (`grid-tick.ts#applyZoneCommitDeltas`).

## Fix

- Wire the zero-caller helpers that the docs present as settlement authorities
  (`bufferMaskBlocked`, `applyCropNutrientUptakeToCell`, `zoneLabelCheck`, `qDayForCell`) into
  their named consumers, or mark them explicitly advisory and remove their "enforces"/"live"
  wording from `lat.md/spatial-internals.md` and `lat.md/engine-support.md`.
- Keep `standardCellWeatherFor` advisory only if the docs continue to call it so.

**Evidence:** source-verified by exhaustive grep over `src/farmbench`, `src/_elysia`, and
`tests/`; no runtime probe (see README).
