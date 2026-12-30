# Stage 5 — Settings and calibration (best and worst)

**Verdict: partially functional (F-01: leased planter arrives uncalibrated).**

Evidence class: **source-verified**. No runtime probe was run.

## Evidence matrix

| Gate | Observation | Source symbol | Class |
|---|---|---|---|
| Kinds / interval | `CALIBRATION_KINDS` includes `planter`; `CALIBRATION_INTERVAL_DAYS.planter = 365`; 1 worker hour | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS` | source-verified |
| Error transfer | `planterSeedErrorPct(overdue) = 0.12` when overdue; `calibrationOverdue` treats a missing stamp as overdue | `src/farmbench/engine/calibration.ts#planterSeedErrorPct`, `#calibrationOverdue` | source-verified |
| Live consequence | `applyCalibrationConsequences` emits a `PLANTER_UNCALIBRATED` notice; the actual stand loss is computed in `applyCropWorkOrderCompletion` from `planterSeedErrorPct` → `populationFactor × (1 − seedError)` and `unevenEmergencePenaltyPct` on seed quality | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | source-verified |
| Calibrate tool | `calibrate_equipment { machineId, kind:'planter' }` validates applicability, refuses laid-up and freezing days, stamps `calibrationDays.planter` and charges 1 worker hour | `src/farmbench/tools/registry/machinery-logistics.ts` | source-verified |
| Seed rate | Potato catalog `seed_rates = [2200 lb/ac]`; `seedUnits` must be a positive whole number and defaults to `2200 × acres` | `src/farmbench/catalog/data/crops/potato.json`, `registry-work-order-planting.ts` | source-verified |
| No stand fraction | Potato `typical_final_stand_fraction: null` → `finalStandFraction = 1`; no generic 0.955 corn factor is applied to potato | `src/farmbench/engine/crop-completion.ts`, `catalog/seed-populations.ts#seedPopulationForCrop` | source-verified |
| N reference | `nitrogen_reference_lb_ac: 200`; `potatoExcessNitrogenGradeFactor` uses `200 × 1.12085` kg/ha as the reference and only penalises above 1.5× | `src/farmbench/catalog/data/crops/potato.json`, `src/farmbench/engine/crop-quality.ts#potatoExcessNitrogenGradeFactor` | source-verified |
| Delivered calibration | Buying (new or used) stamps `calibrationDays` from catalog capabilities (`plant → planter`) via `deliveredCalibrationDays` / `calibration_kit` | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` | source-verified |

## Trace

- **Completion path:** `order.machineId` is the tractor; the planter is resolved as
  `order.configuredAttachmentId ?? plantMachine.attachmentId`. The planter's
  `calibrationDays.planter` is what `applyCropWorkOrderCompletion` reads.
- **Best case:** calibrated planter → `seedErrorPct = 0`, full stand population of
  `2200 lb/ac` seed pieces.
- **Worst case:** overdue stamp → 12% population thinning and an uneven-emergence
  quality penalty, persisted into the stand's yield potential and seed quality.
- **Observation:** `PLANTER_UNCALIBRATED` notice names `calibrate_equipment`.

## Finding

- **F-01 (Medium) — a freshly leased planter is uncalibrated from day one.**
  `buy_machine` writes `calibrationDays` via `kitCalibrationDays(...) ??
  deliveredCalibrationDays(...)`, but the `lease_machine` machine object **never
  sets `calibrationDays`** (verified: no occurrence in the lease construction).
  Because `calibrationOverdue` treats a missing stamp as overdue, a new leased
  planter seeds its first potato pass with the 12% population error until the
  agent spends a `calibrate_equipment {kind:'planter'}` call. A purchased unit
  arrives calibrated, so the two acquisition paths are not equivalent.
  Fix: stamp `deliveredCalibrationDays(equipment.capabilities ?? [],
  dayOrdinal(state.clock.yearIndex, state.clock.day))` on the leased machine, as
  the buy path does.
  Regression: +lease a planter, plant once without calibrating, confirm the stand
  has no 12% population thinning; −a leased planter whose calibration stamp ages
  past 365 days still receives `planterSeedErrorPct`.