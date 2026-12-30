# 4. Settings and calibration: best and worst

## Scope

Ballast/tyre/planter calibration clock, an overdue paired planter's persisted outcome, and `configure_machine` recording the chosen implement.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Kinds & interval | `calibrate_equipment` | order 69, `M/A/E` | handler validates `kind ∈ CALIBRATION_KINDS` | writes `calibrationDays[kind] = dayOrdinal(year, day)` | Night reads the same stamp | `CALIBRATION_INTERVAL_DAYS` (planter 365, tyres 365, sprayer 180 …) | `nextDueDay/nextDueYearIndex` returned; status projects due/overdue | worker-hours via labour path (owner hours or pay), no extra cash line | `engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS` | source-verified |
| Applicability & gates | `calibrate_equipment` | `M/A/E` | handler | rejects `CALIBRATION_NOT_APPLICABLE`, `MACHINE_LAID_UP`, `FROZEN_GROUND`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED` | — | rejection is non-destructive | actionable hint/code | — | `tools/registry/machinery-logistics.ts` (`calibrateToolEntry`) | source-verified |
| Overdue planter → stand | planting completion | scheduler `crop-completion` | reads `planterSeedErrorPct(calibrationOverdue('planter', …))` | population factor `(1 − seedErrorPct)`; `unevenEmergencePenaltyPct` reduces seed quality | — | persisted stand/population and graded lot | `PLANTER_UNCALIBRATED` notice at Night | — | `engine/calibration.ts#planterSeedErrorPct`, `#unevenEmergencePenaltyPct`, `engine/crop-completion.ts` | source-verified |
| RTK lapsed → overlap waste | spray settlement | — | `overlapWastePct(!rtkInstalled)` | extra spray litres and `crop_protection` debit | Night `applyCalibrationConsequences` | `efficacyStamps` per order | `SPRAYER_UNCALIBRATED` notice | repairs/crop_protection debit once per order | `engine/calibration.ts#overlapWastePct`, `machinery-system.ts` | source-verified |
| Configure record | `configure_machine` | `M/A/E` | handler resolves fleet/catalog | stamps `machine.configure`, `attachmentId`, `headerId`; refuses mismatch | activation reads stored pairing | `configure` persisted in `MachineState` | `switchHours`/`switchKm` returned | option price if any | `tools/registry/machinery-configure.ts` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Calibration stamps reset the clock | source-verified | `calibrate_equipment` handler |
| Overdue planter changes persisted stand/seed quality | source-verified | `crop-completion.ts`, `planterSeedErrorPct`, `unevenEmergencePenaltyPct` |
| Overlap waste on lapsed RTK | source-verified | `overlapWastePct`, `applyCalibrationConsequences` |
| `configure_machine` persists the chosen implement | source-verified | configure handler |

## Stage verdict

**Fully functional** (source-verified) — calibration resets, overdue-planter penalties and configure persistence are all consumed by persisted outcomes.
