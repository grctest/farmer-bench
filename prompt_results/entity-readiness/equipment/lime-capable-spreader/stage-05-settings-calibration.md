# Stage 5: Settings and calibration

Verdict: **Functional** (no fabricated spreader interval).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Calibration kinds | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` (`calibration.ts:47-60`): planter, sprayer, combine, tyres, cultivator_depth, irrigation, tmr_mixer, thermostat, milking_parlor, mower, baler, mulcher. No spreader kind. |
| Intervals | `#CALIBRATION_INTERVAL_DAYS` (`calibration.ts:84-99`): planter 365, sprayer 180, combine 365, tyres 365, plus the other published kinds. |
| Purchase stamps | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (`machinery.ts:336-353`): only plant/spray/harvest capabilities stamp planter/sprayer/combine. A `fertilize` spreader gets none. |
| Overdue default | `#calibrationOverdue` (`calibration.ts:304-332`): a missing stamp is overdue. |
| Consequence gate | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (`machinery-system.ts:1234-1260`): skips a machine with no `calibrationDays` unless the order is plant/till/bale, so a fertilize pass reaches no calibration branch. |
| Spread width / rate | Catalog `working_width_m` 12.2 and the lime rate are validated at booking (`registry-work-order-lime.ts:56-78`, `116-127`). |
| Tyre pressure | `configure_machine` `tyrePressureKpa` persists and feeds `machinePhysicsForOrder` compaction. |
| Pre-consumption disclosure | `createLimeWorkOrder` returns `tonsPerAcre`, `fieldAcres`, `hopperLoads`, `workingWidthM`, `expectedPhDelta` and warnings before tons are spent (`registry-work-order-lime.ts:240-262`). |
| Persisted state | `machine.calibrationDays`, `machine.configure`. |
| Ledger / NAV | No spreader calibration fee exists to charge. |
| Evidence class | source-verified. |

## Assessment

Because `fertilize` maps to no calibration kind, the spreader is never stamped
and the consequence loop skips it: no bogus overdue interval and no spurious
tyre notice. Width and rate are disclosed and validated at booking, and a
mis-set rate is visible in the returned `expectedPhDelta` before consumption
rather than only as a next-season pH shortfall.

## Gaps

None.
