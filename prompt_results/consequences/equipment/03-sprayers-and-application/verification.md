# Verification

## Method

Source-only. No app, dispatcher probe, test, lint, typecheck, `lat check`, full
check chain or live provider was run (batch RULES). Runtime behavior is **not
re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Both sprayer ids exist in the catalog | Pass | `equipment.json` |
| V2 | Pull sprayer is in the opening fleet; self-propelled is not | Pass | `equipment.json#starting_fleet` |
| V3 | Pull sprayer requires a ≥75 hp tractor | Pass | `machineCapabilityVerdict` |
| V4 | T3 self-propelled acquisition needs qualification and lead time | Pass | `machineTierAllowedFor`; catalog `lead_time_days: 35` |
| V5 | Label/rate/buffer/REI/PHI gates refuse at booking | Pass | `sprayLegalContextWithBuffer`, `checkApplicationLabel` |
| V6 | Drift complaints reach neighbour standing | Pass | `applySprayDriftComplaints`, `recordDriftComplaint` |
| V7 | Unclean changeover refuses for registered machines | Pass | `changeoverReason` |
| V8 | Unregistered machine skips residue and changeover | **Fail** | `recordSprayResidue` no-op |
| V9 | Residue refusal is consumed by an outlet | **Fail** | `sprayResidueRefusal` no caller |
| V10 | Boom-spill seam has a writer and a tool | **Fail** | no caller of `recordBoomSpill` |
| V11 | Machine spill seam has a writer | **Fail** | no caller of `recordMachineSpill` |
| V12 | Calibration error reaches efficacy/fuel | Pass | `regimeFuelUplift`, `applyCalibrationConsequences` |
| V13 | Never-calibrated sprayer gets the over-apply notice | **Fail** | guard `continue` |
| V14 | Cleanout clears only the named machine's residue | Pass | `cleanSprayer` |
| V15 | Rinsate disposal is idempotent per machine/day | Pass | `rinsateRecordIdFor` |
| V16 | Pollution notice gates only within 30 days | Pass | `pollinatorNoticeActive` |
| V17 | Repair is once-keyed | Pass | `repairLedgerOnceKey` |
| V18 | Fire path is wired | Pass | `rollMachineFireIgnition`, `settleMachineFireLoss`, `settleMachineFireCleanup` |
| V19 | Service is bounded and does not bypass downtime | **Fail** | `runScheduledMaintenance` |
| V20 | Self-propelled sprayer gets water-freeze risk with winter fuel | **Fail** | `applyMachineColdExposure` |

## Replay / year-boundary assertions (source-derived, not executed)

- Rinsate ids include year and day; a replay the same day returns
  `ALREADY_CONTAINED`.
- REI uses `untilTick` plus `untilYearIndex`; plant-back uses year+day.
- Calibration ordinals are absolute day ordinals.
- Lay-up drains residue and stamps `sprayerLayUp` for the year; a prior-year
  lay-up does not gate the next year.
- Contamination and storage records persist until cleaned or capped.

## Authorized probe evidence

None.

## Explicit non-re-probed statements

- Seeds 1/2/3 and 365/730-day outcomes.
- Seeded contamination, rinsate detection, drift and breakdown draws.
- Buyer behavior for residue-stamped lots.
- Agent observability of alerts.
