# Verification

Static re-verification on 2026-12-28 against the current `src/` and non-test `lat.md/` tree. **No runtime probe was run**; no fixed-seed dispatcher calls or state hashes exist for this pass. Evidence class is `source-verified` for every behavioural claim; the event annual rates are `committed-artifact`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 96 |
| `src/farmbench/engine/weather-compound-disasters.ts#COMPOUND_DISASTER_CAMPAIGNS` | yes | yes | yes | 10 |
| `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#fieldWeather` | yes | yes | yes | 23 |
| `src/farmbench/engine/weather.ts#hailDamageForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` | yes | yes | yes | 1 (declaration only — F-04) |
| `src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay` | yes | yes | yes | 4 |
| `src/farmbench/engine/soil.ts#updateSoilWithFlux` | yes | yes | yes | 5 |
| `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` | yes | yes | yes | 4 |
| `src/farmbench/engine/water-rights.ts#winterisationStatus` | yes | yes | yes | 17 |
| `src/farmbench/engine/tile-drainage.ts#pondDepthMmForField` | yes | yes | yes | 4 |
| `src/farmbench/engine/livestock-depth.ts#HEAT_DANGER_THI` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` | yes | yes | yes | 19 |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | yes | 5 |
| `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` | yes | yes | yes | 9 |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` | yes | yes | yes | 20 |
| `src/farmbench/engine/work-windows.ts#assessWorkWindow` | yes | yes | yes | 15 |
| `src/farmbench/engine/weather.ts#forecastIntervalCoverage` | yes | yes | yes | 9 |
| `src/farmbench/engine/work-windows.ts#workWindowGate` | yes | yes | yes | 12 |
| `src/farmbench/engine/events.ts#WILDFIRE_SMOKE_INDEX` | yes | yes | yes | 4 |
| `src/farmbench/catalog/climate.ts#loadClimateCatalog` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR` | yes | yes | yes | 13 |
| `src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability` | yes | yes | yes | 6 |
| `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct` | yes | yes | yes | 2 |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | 11 |
| `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` | yes | yes | yes | 2 |
| `src/farmbench/engine/phenology.ts#gddForDay` | yes | yes | yes | 23 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 11 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/facade.ts#stateHash` | yes | yes | yes | 170 |
| `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` | yes | yes | yes | 5 |
| `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` | yes | yes | yes | 3 (one caller — F-03) |
| `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` | yes | yes | yes | 2 |
| `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` | yes | yes | yes | 3 |

## Supporting symbols cited in findings

| Anchor | Present | Callers | Note |
|---|---|---|---|
| `src/farmbench/engine/events.ts#compoundLossFactor` | yes | agronomy.ts (1) | Uses `find`, not max (F-01) |
| `src/farmbench/engine/events.ts#compoundEventFactor` | yes | events.ts, events tool | Cap 2 |
| `src/farmbench/engine/events.ts#activeCompoundDisasters` | yes | events.ts night block | Year-unscoped (F-02) |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | events.ts | Counts active events |
| `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_CARRYOVER_ID` | yes | observe-alerts, observe | Alert id |
| `src/farmbench/engine/soil-grading.ts#COMPACTION_PROJECTION_ID` | yes | observe.ts, observe-alerts.ts | Advisory id |
| `src/farmbench/engine/soil-grading.ts#DEEP_COMPACTION_ENABLING_TOOL` | yes | observe-alerts.ts | `get_soil_report` |
| `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | yes | crop-completion-harvest.ts, observe-views.ts | Reads raw `deepCompaction` (F-03) |
| `src/farmbench/engine/water-rights.ts#burstPipeOutcome` | yes | agronomy-field-weather, agronomy-charges | Live |
| `src/farmbench/engine/water-rights.ts#clearBurstFromField` | yes | water-operations.ts | Only repair clearer |
| `src/farmbench/engine/tile-drainage.ts#tileBlowoutCooldownActive` | yes | agronomy-field-weather | One blowout/field-year |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | crop-completion-harvest | Grade authority |
| `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure` | yes | agronomy.ts (2409) | Night-only |
| `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` | yes | perennial tools/engine | Live |
| `src/farmbench/engine/perennial-blocks.ts#removeBlock` | yes | perennial tools | Paid exit |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` | yes | observe-alerts / observation | Read-only |
| `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` | yes | crop-quality.ts | Live |
| `src/farmbench/engine/crop-quality.ts#yearsSinceCrop` | yes | crop-quality.ts, registry-work-order-planting | Live |
| `src/farmbench/engine/observe.ts#observationDelta` | yes | buildObservation/tests | Live |
| `src/farmbench/engine/scoring.ts#forcedLiquidationNav` | yes | scoring façade | Live |
| `src/farmbench/engine/water-operations.ts#assessWorkWindow` equivalent — `work-windows.ts#assessWorkWindow` | yes | registry, workforce, scheduler | Live |
| `src/farmbench/engine/events.ts#startDisasterCampaign` / `#armDisasterCampaign` | yes | facade, events tool | Live |
| `src/farmbench/engine/events.ts#createEventSystem` | yes | systems.ts | Night campaign + event draw |

## Source files cited

All present: `src/farmbench/catalog/climate.ts`, `engine/agronomy-field-weather.ts`, `engine/agronomy.ts`, `engine/calibrated-weather.ts`, `engine/crop-operations.ts`, `engine/crop-quality.ts`, `engine/events.ts`, `engine/facade.ts`, `engine/ledger.ts`, `engine/livestock-depth.ts`, `engine/livestock-ration.ts`, `engine/livestock-reserves.ts`, `engine/observe-alerts.ts`, `engine/observe.ts`, `engine/perennial-blocks.ts`, `engine/pests.ts`, `engine/phenology.ts`, `engine/scoring.ts`, `engine/soil-grading.ts`, `engine/soil.ts`, `engine/spatial/weather-field.ts`, `engine/tile-drainage.ts`, `engine/timing-curves.ts`, `engine/water-operations.ts`, `engine/water-rights.ts`, `engine/weather-compound-disasters.ts`, `engine/weather.ts`, `engine/work-windows.ts`, `engine/clock.ts`, `engine/systems.ts`, `engine/automation.ts`, `engine/power-system.ts`, `engine/infrastructure-assets.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/field-history.ts`, `engine/livestock-tick.ts`, `engine/livestock-husbandry.ts`, `persistence/snapshot-storage.ts`, `runner/tool-validation.ts`.

## lat.md references checked

- `lat.md/weather.md` — #Daily weather, #Forecasts, #Field weather, #Climate regimes, #Seed and rate authority, #Work windows (all present).
- `lat.md/environmental-systems.md` — #Night-bound inspection and advisory separation (present).
- `lat.md/land-water.md` — #Drainage, #Irrigation hazards and frost, #Crop history and rotation (present).
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/state-model.md`, `lat.md/invariants.md`, `lat.md/scoring.md` (present).
- `README.md`, `CHANGELOG.md` (present).

No unresolved `lat.md` reference.

## Source-derived year-boundary / replay assertions

These are the assertions a future fixed-seed probe should verify; they are **source-derived, not executed**:

1. `clock.ts#advancePhase` at `day=365, phase='night'` yields `{ yearIndex: yearIndex+1, day: 1, phase: 'morning' }` with no state-reset branch for field soil/drainage/pest/perennial stamps.
2. `field.deepCompaction` carried at 0.5 remains 0.5 in year 1 state, while `deepCompactionCarryoverAlerts` would disclose 0.45 (F-03).
3. A campaign armed at `startDay=150` in year 0 re-fires at day 150 in year 1 with event ids `EV-1-campaign-...` (F-02).
4. `stateHash` is a pure `canonicalHash(state)`; replay of the same seed reproduces the same hash.
5. `writeSnapshotImpl` reuses an existing `(run_id, tick, state_hash)` row and therefore cannot duplicate a snapshot on reflection/replay.
6. `postLedgerEntry` once-keys burst/fire postings; a repeated action with the same once-key is a no-op.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks or live providers were run. No fixed-seed public-dispatcher probe was authorised or executed; no exact tool calls or state hashes were recorded. Seeds `1`, `2`, `3` and the 730-day continuation are documented as run identity only. Multi-season NAV deltas remain **not verifiable** from static code alone.

## Summary

- Anchors checked: 39
- Missing anchors: 0
- Zero-caller anchors: 1 (`assertFrostHarvestGateParity`) plus the disclosure-only `deepCompactionCarryover` settlement divergence
- Unexported anchors: 0
- Unresolved `lat.md` references: 0
- Runtime-probed claims: 0

