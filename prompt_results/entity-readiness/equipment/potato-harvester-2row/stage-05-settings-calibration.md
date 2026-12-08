# Stage 05 - Settings and calibration

**Stage question:** Are combine/tyre calibration intervals applied only where the model exposes them (not invented for this trailed lifter), and is a bad setting disclosed before grade loss?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Calibration kinds and intervals exist for combine and tyres | src/farmbench/engine/calibration.ts#CALIBRATION_KINDS (51), #CALIBRATION_INTERVAL_DAYS (90) | source-verified | Confirmed |
| Calibration consequences run on the Night tick | src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences (1166) | source-verified | Confirmed |
| No digger/web-speed/stone-separator calibration kind is invented for this set | src/farmbench/engine/calibration.ts#CALIBRATION_KINDS | source-verified | Confirmed |
| Harvest settings that exist are read from the order and machine state | src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449); src/farmbench/engine/harvest.ts#combineLossFromSettings (355) | source-verified | Partial |
| Acquired set is calibrated at purchase for its harvest capability | src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays (332) | source-verified | Confirmed |

## Trace

calibrate_equipment -> calibrationDays stamp -> Night applyCalibrationConsequences -> harvest settlement reads persisted settings -> grade/value. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The model does not expose a digger-depth/web-speed/stone-separator routine, and none is invented - the prompt only asks that intervals apply where exposed (source-verified).
- This trailed lifter takes no combine rotor loss because `applyCombineLoss` skips a non-combine catalog kind; the lifter's grade loss is booked through the harvest quality overlay.
- Enhancement pass: the purchase stamp is `combine` (`deliveredCalibrationDays` maps `harvest`), yet `calibrationKindsForMachine` returns `[]` for kind `specialist`, so `calibrate_equipment` refuses every kind while the unconditional tyre branch emits a `TYRES_UNCALIBRATED` notice that cannot be cleared (NEW-01 in findings-and-fixes.md; source-verified).
