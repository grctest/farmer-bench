# Stage 4 — Weather and climate: good and bad

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled ✓ · Repeatable ✓ → **Partially functional** (ALF-01/ALF-06).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; `lat.md/weather.md`, `lat.md/crops.md#Planting timing and weather losses` are **committed-artifact** intent. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Alfalfa GDD basis 5/30 °C, 1000 per cut, no vernalization; engine uses canonical °C-days, °F rejected/scaled | `catalog/data/crops/alfalfa.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54`; `engine/phenology.ts#gddForDay` (see `lat.md/crops.md:17`) | source-verified | Effective |
| Per-cut yield split: annual potential ÷ `harvest.months.length` (4) | `engine/crop-completion.ts:631-637` | source-verified (source-derived arithmetic) | Effective |
| Soil-temperature gate 5 °C for alfalfa, consumed in planting | `engine/timing-curves.ts#PLANTING_SLOPES.alfalfa.minSoilTempC:115-122`; `engine/crop-zones.ts:330`; `soilTemperatureGate:179` | source-verified | Executed |
| Crusting, waterlogging, drought ET/ Ky, flowering heat, hail, frost live | `engine/timing-curves.ts#CRUSTING_EMERGENCE:353`, `#crustingEmergenceLossFraction:363`, `#crustingStandFactor:194`; `engine/yield.ts#WATER_STRESS_KY:190`, `#waterStressFactor:89`, `#etDeficitYieldFactor:262`; `engine/weather.ts#hailDamageForField`; `agronomy.ts:1304-1308` | source-verified | Effective |
| Post-plant crusting on alfalfa field is observed and replant advice published | `tools/registry/observability.ts:1323-1325`; `engine/observe-alerts.ts:840-864` | source-verified | Observable |
| Flowering date published for planning | `engine/phenology.ts#predictedFloweringDayFor:13`; `engine/observe-views.ts:1537-1539` | source-verified | Observable |
| **Rain/humidity reach a real cure/moisture gate only in the separate `manage_forage` seam (`advanceCuring`), not in the crop-harvest path** | `engine/forage.ts#advanceCuring:304-333`, `#advanceForageNight:336` (called at `engine/labor-system.ts:597`); vs `engine/crop-completion.ts#estimateHarvestMoisture:374-379` (hay → `null`) | source-verified | **Effective ✗ / Observable ✗** (ALF-01, ALF-03) |
| **Rain damage is an unused optional argument of `alfalfaForageQuality`** | `engine/crop-quality.ts#alfalfaForageQuality:305-327` (`rainDamagePct`), caller `harvestQualityOverlay:439-452` omits it | source-verified | **Effective ✗** (ALF-06) |

## Full trace

- **Public tool/action + schema.** `get_weather_forecast`, `get_climate`, `manage_work_windows`, `manage_forage` (`action: schedule|test|budget|status`), `harvest_field`; generated schemas carry `fieldId`, `cropId`, `operation`, `storageId`, `action`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380`, `providerVisibleTools:520`, `availableToolsForState:498`; none of these weather tools are gated behind alfalfa-specific state.
- **Handler.** `observability.ts#getFieldStatus` projects `weatherOutlook` (`observe-views.ts:1467-1508`); `registry-work-order-forage.ts#forageToolEntries:29` (`schedule` → `createOperationWorkOrder` with `kind:'forage_field'`); `harvest_field` → `createHarvestWorkOrder` (`registry-work-order-harvest.ts:32`).
- **Engine mutation.** `agronomy.ts` nightly GDD, `phenology.ts` stand advance, `forage.ts#advanceCuring` windrow moisture/quality, `soil.ts` water flux, `yield.ts#etDeficitYieldFactor` into quality.
- **Scheduler/Night caller.** `runTick` order; `labor-system.ts#runNightDomainPasses:597` calls `advanceForageNight` so windrows cure even on owner-only farms.
- **Persisted state and invariants.** `field.gddAccrued`, `stand.qualityHistory`, `stand.hailDamagePct`, `stand.waterStressKyStage`, `stand.etDeficitFactor`, `forage.fields[].rainHits/moisturePct/qualityPct`; `assertStateInvariants` per tick.
- **Observation/alert.** `FieldObservation.weatherOutlook`, `hailDamagePct`, `floweringHotDays`, `predictedFloweringDay`, `waterStressKyStage`, `etDeficitFactor` (`observe-views.ts:1429-1558`); `forageAlerts` in `get_field_status`/`manage_forage status`.
- **Ledger/NAV settlement.** ET-deficit and heat factors multiply `nutrientQuality`/`thermalQuality` into `settledValueFactor` (`agronomy.ts:1300-1332`, `crop-completion.ts:1138-1147`); forage moisture multiplies bale value (`forage.ts:477-484`).
- **Source symbols.** `engine/timing-curves.ts#CRUSTING_EMERGENCE:353`; `engine/yield.ts#WATER_STRESS_KY:190`; `engine/forage.ts#advanceCuring:304`, `#advanceForageNight:336`; `engine/labor-system.ts:597`; `engine/crop-completion.ts#estimateHarvestMoisture:367`; `engine/crop-quality.ts#alfalfaForageQuality:305`.

## Defects

ALF-01 (High) and ALF-06 (High): the catalog hay moisture bands and rain-on-hay are real only in `manage_forage`; `harvest_field` cannot see them, and `alfalfaForageQuality`'s rain parameter has no caller.
