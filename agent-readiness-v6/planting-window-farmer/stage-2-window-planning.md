# Stage 2 — Window planning

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Per-crop planting slopes, calibrated soil-temperature gates, frost-tender overrides, final-planting dates and remaining GDD; verify March run days convert to Jan insurance dates and that warnings, hard gates and override consequences are distinct.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — planning curves are consumed by work-order creation, not exposed as a standalone tool` | no separate registry entry | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#plant_field` | frostOverride/finalPlantingOverride/plantingDay aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | plant_field requires fieldId, crop and seedUnits alternatives | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | reads frostOverride/finalPlantingOverride and frost gate | source-verified |
| Engine mutation | `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor / #calibratedPlantingSoilTempGate / #finalPlantingCoverage` | slope/temperature/coverage math | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` | GDD accumulation runs on ticks | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#janDayOfYearFromRunDay` | March run day converted to Jan-based extension date before pricing | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | planting-window guidance surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/crop-completion.ts#FINAL_PLANTING_VOID_FACTOR` | late-planting penalty changes lot value at completion | source-verified |

## Positive path

calibratedPlantingYieldFactor and finalPlantingCoverage both receive janDayOfYearFromRunDay(completedClock.day), so timing tables and insurance dates share one unit; frost gate warnings and hard overrides are distinct.

## Negative / guard path

An override with no endorsement restores coverage for free (V28-01); frost overrides are explicit and carry failedStandRisk rather than a hard price.

## Exact citations

- `src/farmbench/engine/crop-completion.ts#janDayOfYearFromRunDay`
- `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`
- `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`
- `src/farmbench/engine/water-rights.ts#frostPlantingGate`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V28-01 | High | free coverage override. |
