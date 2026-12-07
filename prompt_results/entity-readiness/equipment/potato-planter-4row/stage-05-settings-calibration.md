# Stage 05 - Settings and calibration

**Stage question:** Does the 365-day planter calibration drive persisted population error consumed at planting, honour the 2200 lb/ac seed-piece rate with no final-stand fraction, and disclose the 200 lb/ac N need?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Planter is a calibration kind with a 365-day interval and 1 worker-hour | src/farmbench/engine/calibration.ts#CALIBRATION_KINDS (51), #CALIBRATION_INTERVAL_DAYS (90) | source-verified | Confirmed |
| Overdue planter error is 12% | src/farmbench/engine/calibration.ts#planterSeedErrorPct (335), #UNCALIBRATED_SEED_ERROR_PCT (280) | source-verified | Confirmed |
| Calibration consequences run on the Night tick | src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences (1166) | source-verified | Confirmed |
| Planting consumes persisted seed error and emergence penalty | src/farmbench/engine/crop-completion.ts#applyPlantCompletion (760), planterSeedErrorPct call (914) | source-verified | Confirmed |
| Final-stand fraction is applied only for canola, not potato | src/farmbench/engine/crop-completion.ts (1006) | source-verified | Confirmed |
| Potato seed rate 2200 lb/ac, null typical final stand, N reference 200 lb/ac | src/farmbench/catalog/data/crops/potato.json | source-verified | Confirmed |
| Acquired planter is calibrated at purchase | src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays (332) | source-verified | Confirmed |

## Trace

calibrate_equipment -> calibrationDays stamp -> Night applyCalibrationConsequences -> calibrationOverdue(planter) -> planterSeedErrorPct -> applyPlantCompletion population/quality -> stand. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The 2200 lb/ac potato seed-piece rate and null final-stand fraction are honoured; the canola-only finalStandFraction branch leaves potato at 1 (source-verified).
- The 200 lb/ac N reference is visible through `potatoExcessNitrogenGradeFactor` and the crop catalog, and excess N caps grade rather than only pricing fertilizer.
- A newly bought or leased planter is stamped calibrated at purchase, so the opening-error defect seen on the starting-fleet 8-row planter does not apply here.
