# Stage 4 — Settings and calibration: best and worst (`planter_8row`)

**Stage verdict: Partially functional.** (Whole-field path wired; default zoned path bypasses the consequence; opening fleet starts overdue.)

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | `calibrate_equipment` (order 69, phase `M/A/E`) requires a catalog-applicable `kind`; `get_machinery_status` publishes `calibrationDays`. | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `src/farmbench/tools/registry/machinery.ts#get_machinery_status:781` | source-verified |
| Reachable | `CALIBRATION_KINDS` includes `planter`; interval 365 days; worker hours 1. Lay-up and frozen-day gates refuse calibration with `MACHINE_LAID_UP` / `FROZEN_GROUND`. | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`; `calibrateToolEntry:132–203` | source-verified |
| Executed | `calibrationOverdue` treats a missing stamp as never calibrated. `applyCalibrationConsequences` (machinery tick, every phase) posts `PLANTER_UNCALIBRATED` with `planterSeedErrorPct = 0.12` and `unevenEmergencePenaltyPct = err^2`, and names `calibrate_equipment` in the notice. | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`; `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences:1313–1326` | source-verified |
| Effective | Whole-field plant completion resolves the bound implement's calibration stamp (`attachmentMachine ?? stampedImplement ?? plantMachine`) and thins stand population by `(1 - seedError)` and seed quality by `(1 - emergencePenalty)`; freshly calibrated planter gives population error 0. | `src/farmbench/engine/crop-completion.ts#applyPlantCompletion:906–961` | source-verified |
| **Broken on default zoned fields** | Zoned plant completion goes through `applyZoneDECommit` and skips `applyCropWorkOrderCompletion`; zone stands use `effectData.populationFactor` directly and receive no penalty. `applyFieldOperationCompletion` returns unchanged for `plant`. | `src/farmbench/engine/scheduler/index.ts:2644–2706`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:780–1004`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1656–1665` | source-verified |
| Observable | `PLANTER_UNCALIBRATED` notice + `CALIBRATION_STATUS` notice; `get_machinery_status` publishes stamp and `nextDueDay` from `calibrate_equipment`. | `src/farmbench/engine/machinery-system.ts:1313–1326, 708–727`; `calibrateToolEntry:287–310` | source-verified |
| Settled | 1 h calibration accrues as labour pay through `updateWorkerDay` (owner default unpriced but recorded); no separate cash/repairs line. Repeat within interval recharges 1 h (PL8-CAL-REPEAT). | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry:204–262` | source-verified |
| Durable | `calibrationDays` persisted on machine; `assertStateInvariants` and runTick validate post-invoke state. | `src/farmbench/engine/state/land-state.ts#MachineState`; `src/farmbench/runner/dispatcher.ts:1620` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| `CALIBRATION_KINDS`, interval 365, worker-hour 1 | `calibration.ts` | source-verified | Pass |
| Overdue planter posts `PLANTER_UNCALIBRATED`, 12% seed error, uneven-emergence penalty | `machinery-system.ts#applyCalibrationConsequences`; `calibration.ts#planterSeedErrorPct`, `#unevenEmergencePenaltyPct` | source-verified | Pass (notice) |
| Consequence reaches persisted stand | `crop-completion.ts#applyPlantCompletion` | source-verified | Pass **only on unzoned fields** |
| Consequence reaches default zoned stands | `scheduler/index.ts` + `crop-zone-commit.ts` | source-verified | **Fail — PL8-ZONE-CAL (High)** |
| Opening fleet planter calibrated at day 0 | `scenario.ts:587–620` (no stamp) | source-verified | **Fail — PL8-NEW-CAL-DEBT (Medium)** |
| Newly bought planter calibrated at purchase | `machinery.ts#deliveredCalibrationDays`, `buy_machine:1238–1248` | source-verified | Pass (prior caveat narrowed) |
| 1 h charged once per interval | `calibrateToolEntry` | source-verified | Fail (Low) — PL8-CAL-REPEAT |
| Calibration cannot be instantaneous while laid up/frozen | `calibrateToolEntry:164–203` | source-verified | Pass |

## Stage findings

- **PL8-ZONE-CAL (High)** — calibration consequence (and precision-meter/compaction) bypassed on the default zoned plant path.
- **PL8-NEW-CAL-DEBT (Medium)** — opening-fleet unit has no calibration stamp.
- **PL8-CAL-REPEAT (Low)** — no once-per-interval guard.
- **Resolved:** a new *purchased* planter is stamped calibrated at acquisition; `MACHINE_COLD_*` and lay-up gates on calibration are live.

Runtime behavior not re-probed.
