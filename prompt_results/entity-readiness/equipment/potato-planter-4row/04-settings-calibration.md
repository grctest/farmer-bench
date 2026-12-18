# Stage 4 — Settings and calibration: best and worst

**Stage verdict: Partially functional** (source-verified). The whole-field path is fully wired; the **default zoned path drops the planter calibration error** (finding PP4-ZONE-CAL, High).

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| `CALIBRATION_KINDS` includes `planter`; `CALIBRATION_INTERVAL_DAYS.planter = 365` | `engine/calibration.ts# CALIBRATION_KINDS` (39–52), `#CALIBRATION_INTERVAL_DAYS` (76–91) | source-verified | Confirmed |
| `planterSeedErrorPct` = 12% when overdue, 0 otherwise | `calibration.ts#planterSeedErrorPct` (324–326), `#UNCALIBRATED_SEED_ERROR_PCT = 0.12` (269) | source-verified | Confirmed |
| `applyCalibrationConsequences` posts `PLANTER_UNCALIBRATED` with enabling tool `calibrate_equipment` on a live work order | `engine/machinery-system.ts#applyCalibrationConsequences` (1215–1478, plant branch 1313–1326); wired at line 665 | source-verified | Confirmed; notice only, does not itself mutate the stand |
| Whole-field completion consumes the real error, not a caller stand | `engine/crop-completion.ts#applyPlantCompletion` (906–961): `seedErrorPct = planterSeedErrorPct(calibrationOverdue('planter', calibrationSource.calibrationDays?.['planter'], ...))`, then `planterPopulationFactor = effectData.populationFactor × (1 − seedErrorPct) × ...`, `seedQuality × (1 − emergencePenalty)` | source-verified | Confirmed; committed regression `#PP4-01` pins thinner uncalibrated stand (committed-artifact) |
| **Zoned (default) plant settlement consumes raw `effectData.populationFactor` with no planter error** | `engine/crop-zone-commit.ts#applyZoneDECommit` case `'plant'` (780–1005): `populationFactor` from `effectData['populationFactor']` (842–849), `seedQuality` from `effectData['seedQuality']` (823–836); no `planterSeedErrorPct` import (only `calibrationOverdue` for combine at line 13) | source-verified | **Confirmed defect** — see PP4-ZONE-CAL |
| Whole-field completion skipped on zoned fields | `engine/scheduler/index.ts:2644–2677`: `deGated && deZoned` → whole-field `applyCropWorkOrderCompletion` skipped | source-verified | Confirmed; default opening fields carry zones (`scenario.ts#buildOpeningStripZonesForField`, lines 731–747) |
| `zoneStandPlanterParity` is an exported planter-stand parity authority | `engine/crop-zones.ts#zoneStandPlanterParity` (603–625) | source-verified | Exported but **no production caller** (only definition found in `src/`), so it does not close the zoned path |
| 2200 lb/ac seed-piece rate; no final-stand fraction; no 0.955 corn factor on potato | `catalog/data/crops/potato.json#planting.seed_rates` (33–38) = 2200 lb/ac; `#typical_final_stand_fraction: null` (39); `crop-completion.ts:1025–1026` uses `?? 1` | source-verified | Confirmed; `finalStandFraction = 1` for potato |
| 200 lb/ac N recommendation visible at planting | `catalog/data/crops/potato.json#nitrogen_reference_lb_ac = 200` (103); `tools/registry/observability.ts#get_nutrient_status` (2589–2628); `engine/observe-alerts.ts#fieldDecisionProjection` (3892); `observe.ts:4227` | source-verified | Confirmed; committed regression `#PP4-08` pins 200 and `enablingTool: fertilise_field` (committed-artifact) |
| New purchase is not calibration-overdue from day 0 | `tools/registry/machinery.ts#deliveredCalibrationDays` (324–339) stamps `{planter: ordinal}` for a `plant`-capability machine at purchase (1241–1248) | source-verified | Confirmed; prior PP-CAL-DEBT resolved |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `calibrate_equipment` (`machinery-logistics.ts#calibrateToolEntry`, order 69, `machinery/calibrate`, `M/A/E`; generated schema admits `machineId`, `kind`, `workerId`), `get_nutrient_status` (observability), `get_field_status`, `plant_field`.
- **Registration / availability.** `calibrate_equipment` is a real, provider-visible entry (not a placeholder). It refuses a catalog-inapplicable `kind` (`CALIBRATION_NOT_APPLICABLE`), a laid-up machine (`MACHINE_LAID_UP`) and a freezing day (`FROZEN_GROUND`) before any stamp or worker-hour write.
- **Handler (whole-field).** `applyPlantCompletion` validates `effectData.seedUnit` and recomputes `populationFactor` against the catalog rate (812–823), resolves the calibration source as `attachmentMachine ?? stampedImplement ?? plantMachine` (929–930), applies `seedErrorPct` to population and `unevenEmergencePenaltyPct` to quality, then books `populationFactor`, `seedQuality`, `yieldPotentialPerAcre` into the stand.
- **Handler (zoned, defective).** `applyZoneDECommit` case `'plant'` resolves `populationFactor` and `seedQuality` from `effectData` only; no machine is consulted, so an overdue planter's error never reaches the zone stand. `applyCalibrationConsequences` still posts the `PLANTER_UNCALIBRATED` notice — the agent is told of an error that the stand does not suffer.
- **Scheduler/Night caller.** `createMachinerySystem.run` → `applyCalibrationConsequences` every tick (665); zone commits at `ZONE_COMPLETE` (`scheduler/index.ts:1167`) and at whole-field completion fan-out (2661).
- **Persisted state / invariants.** `machine.calibrationDays['planter']` (ordinal), stand `populationFactor`, `seedQuality`, `yieldPotentialPerAcre`, `targetPlantsPerAcre`. Invariants check finite stand values.
- **Observation/alert.** `PLANTER_UNCALIBRATED` notice with enabling tool `calibrate_equipment`; `get_nutrient_status`/`fieldDecisionProjection` publish the 200 lb/ac target.
- **Ledger/NAV settlement.** Calibration consumes worker hours (no separate cash line); stand quality changes flow into `yieldPotential`/harvest value via the agronomy path.
- **Exact symbols.** `calibration.ts#planterSeedErrorPct`, `#calibrationOverdue`, `#CALIBRATION_INTERVAL_DAYS`; `machinery-system.ts#applyCalibrationConsequences`; `crop-completion.ts#applyPlantCompletion`; `crop-zone-commit.ts#applyZoneDECommit`; `crop-zones.ts#zoneStandPlanterParity`.

## Best/worst

- **Best (whole-field):** planter calibrated at purchase, 2200 lb/ac booked, 200 lb/ac N visible → `populationFactor = 1`, `seedQuality` unpenalised, no `PLANTER_UNCALIBRATED` notice.
- **Worst (whole-field):** never-calibrated or 365-day-lapsed planter → 12% population error and 1.44% uneven-emergence penalty persist in the stand.
- **Worst (default zoned):** the notice fires but the zone stand keeps full `populationFactor`/`seedQuality` — the advertised consequence is absent.

## Resolved since prior audit

- **PP-CAL-DEBT (prior Medium)** — **resolved**: a bought planter is stamped calibrated at delivery (`deliveredCalibrationDays`), so it is not overdue from day 0. The remaining defect is different: zone-commit settlement ignores the error even when genuinely overdue.

Back to [index](README.md).
