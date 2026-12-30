# Stage 4 — Settings and calibration (best and worst)

**Stage verdict: Partially functional** (source-verified).

The calibration engine itself is real and correct: `CALIBRATION_KINDS` includes
`planter`, `CALIBRATION_INTERVAL_DAYS.planter = 365`,
`CALIBRATION_WORKER_HOURS.planter = 1`, `planterSeedErrorPct` = 0.12 and
`unevenEmergencePenaltyPct(0.12)` = 0.0144 are consumed by the **whole-field**
`applyPlantCompletion`. `PLANTER_UNCALIBRATED` fires each tick a planter is
working while overdue. However the **default opening scenarios have zoned
fields, and the zoned planting commit never consumes the calibration stamp**
(F-01, Critical) — so for the entity's normal path an overdue planter does not
change the stand at all.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| planter calibration kind exists | `calibration.ts#CALIBRATION_KINDS` | source-verified | Pass |
| interval 365 days | `calibration.ts#CALIBRATION_INTERVAL_DAYS` | source-verified | Pass |
| 1 h worker cost | `calibration.ts#CALIBRATION_WORKER_HOURS` | source-verified | Pass |
| overdue computation treats missing stamp as overdue | `calibration.ts#calibrationOverdue` | source-verified | Pass |
| `planterSeedErrorPct` 0.12 | `calibration.ts` | source-verified | Pass |
| `unevenEmergencePenaltyPct` = `min(1, err²)` | `calibration.ts` | source-verified | Pass |
| `PLANTER_UNCALIBRATED` notice | `machinery-system.ts#applyCalibrationConsequences` (~1385) | source-verified | Pass |
| notice tool mapping | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` → `calibrate_equipment` | source-verified | Pass |
| whole-field seed error applied to stand | `crop-completion.ts#applyPlantCompletion` (~930–960) | source-verified | Pass |
| whole-field uneven-emergence quality penalty | same (`seedQuality`) | source-verified | Pass |
| whole-field factor reads the bound planter stamp | `calibrationSource = attachmentMachine ?? stampedImplement ?? plantMachine` | source-verified | Pass |
| zoned path consumes the calibration stamp | `crop-zone-commit.ts#applyZoneDECommit` | source-verified | **Fail (F-01)** |
| calibration blocked when laid up | `calibrate_equipment` handler (`MACHINE_LAID_UP`) | source-verified | Pass |
| calibration blocked on freezing day | `calibrate_equipment` handler (`FROZEN_GROUND`) | source-verified | Pass |
| 1 h charged once per interval | `calibrateToolEntry` (no debounce) | source-verified | Gap (F-09) |
| deployable calibration at purchase | `buy_machine` `kitCalibrationDays` / `deliveredCalibrationDays` | source-verified | Pass (buy), Fail (lease F-03) |

## Complete trace

- **Public tool / schema:** `calibrate_equipment` (domain `machinery`, action
  `calibrate`, phase `M/A/E`), args `machineId`, `kind`, optional `workerId`.
  `plant_field` carries the pop/depth/down-force settings.
- **Registration / availability:** `calibrateToolEntry` in
  `machineryToolEntries`; `market`? no — machinery domain present in the
  opening state. Not phase-locked beyond `M/A/E`.
- **Handler:** validates kind, resolves catalog-supported kinds via
  `calibrationKindsForMachine`, refuses laid-up / frozen, charges worker hours
  (owner hour budget or hired worker pay + fatigue), stamps
  `calibrationDays[kind] = dayOrdinal(year, day)`.
- **Engine mutation:** `machine.calibrationDays.planter`, optional labour
  accrual, wellbeing owner hours. At planting:
  - whole-field: `applyPlantCompletion` computes
    `seedErrorPct = planterSeedErrorPct(calibrationOverdue('planter', stamp, ordinal))`
    → `planterPopulationFactor *= (1 - seedErrorPct)` and
    `seedQuality *= (1 - unevenEmergencePenaltyPct(seedErrorPct))`.
  - zoned: `applyZoneDECommit` skips all of that (F-01).
- **Scheduler / Night:** `applyCalibrationConsequences` runs every tick; on a
  plant order with an overdue bound planter it adds
  `NOTICE-PLANTER-CALIBRATION-...` (`PLANTER_UNCALIBRATED`).
- **Persisted state:** `machinery.machines[].calibrationDays.planter`.
- **Observation / alert:** `get_machinery_status` projects per-kind
  `{kind,lastCalibratedDay,dueDay,overdueDays,overdue}` and
  `overdueKinds`; observation alerts include `PLANTER_UNCALIBRATED` mapped to
  `calibrate_equipment`.
- **Ledger / NAV:** calibration posts no direct ledger line; 1 h labour is
  accrued through the labour path (owner time it is unpriced but recorded; hired
  worker pay accrues).
- **Invariants:** day stamps must be ≤ current ordinal
  (`calibrationOverdue` throws otherwise); invariant hub runs post-invoke.

## Findings touching this stage

- F-01 (Critical): zoned plant commit does not apply calibration consequences.
- F-04 (Medium): opening fleet planter is overdue from day 0.
- F-09 (Low): no per-interval debounce on `calibrate_equipment`.
