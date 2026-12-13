# Stage 5: Settings and calibration

Verdict: **Functional**.

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`:47-60`) includes `planter`; interval 365 days (`:87`). |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`:336-353`): a `plant` machine is stamped `planter` at delivery. |
| Overdue | `#calibrationOverdue` (`:304-332`). |
| Population error | `#planterSeedErrorPct` (`:335-337`): `UNCALIBRATED_SEED_ERROR_PCT` when overdue, else 0. |
| Consequence | `applyCalibrationConsequences` `plant` branch emits `PLANTER_UNCALIBRATED` with population error and uneven-emergence penalty (`machinery-system.ts:1265-1290`). |
| Stand consumption | `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts:758`) folds `planterPopulationFactor` into `yieldPopulationFactor` (`:1004-1008`); the planter error reaches the persisted stand, not a caller label. |
| Seed rate | Potato catalog `seed_rates` 2200 lb/ac (`src/farmbench/catalog/data/crops/potato.json:35-38`); validated at planting. |
| Final-stand fraction | `typical_final_stand_fraction` is null for potato (`potato.json:39`); `finalStandFraction` applies only to canola (`crop-completion.ts:1004-1008`), so no generic 0.955 corn factor reaches potato. |
| N recommendation | `nitrogen_reference_lb_ac` 200 (`potato.json:120`); published at planting in tool output and used by `potatoExcessNitrogenGradeFactor` above 1.5× (`crop-quality.ts:118-125`). |
| Tyre pressure | `configure_machine` persists `tyrePressureKpa`, feeding compaction. |
| Persisted state | `machine.calibrationDays`, `machine.configure`; stand `targetPlantsPerAcre`, `planterDepthIn`, `downForcePsi`. |
| Observation | `get_machinery_status` calibration; zoned stand parity via `crop-zones.ts#zoneStandPlanterParity` (`:594-616`). |
| Ledger / NAV | Calibration fee via `calibrate_equipment`; population moves yield potential. |
| Evidence class | source-verified. |

## Assessment

The 365-day planter interval is real and its lapse moves a persisted population error into the stand. Potato is planted at 2200 lb/ac with no final-stand haircut, and the 200 lb/ac N reference is visible. A caller cannot substitute a stand value.

## Gaps

None.
