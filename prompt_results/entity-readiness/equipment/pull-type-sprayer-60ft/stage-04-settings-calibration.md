# Stage 04 - Settings and calibration

**Stage question:** Is calibration due every 180 days / 1 h; does overdue produce `sprayerOverapplyPct`, `overlapWastePct`, `SPRAYER_UNCALIBRATED` and a drift notice consumed by completion so chemical use, cost and crop effect are worse; does a fresh sprayer apply the labelled rate; is the cost posted once?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Sprayer 180 d / 1 h | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (88), `#CALIBRATION_WORKER_HOURS` (70) | source-verified | Confirmed |
| 15% over-apply | `#sprayerOverapplyPct`, `#UNCALIBRATED_SPRAY_OVERAPPLY_PCT` (283, 340-342) | source-verified | Confirmed |
| 7.5% overlap waste | `#overlapWastePct`, `#LAPSED_OVERLAP_WASTE_PCT` (286, 359-361) | source-verified | Confirmed |
| Extra chemical cost posted | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (1208-1262) | source-verified | Confirmed |
| `SPRAYER_UNCALIBRATED` notice | same (1253-1262) | source-verified | Confirmed |
| Applied rate used in completion | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (819-850) | source-verified | Confirmed |
| Starting sprayer has no stamp, so both spray consumers skip the consequence | `src/farmbench/engine/scenario.ts` (590-615); `machinery-system.ts` (1195-1205); `crop-operations.ts` (833-846) | source-verified | Gap (corrected: exempt, not overdue) |
| No once-per-interval guard | `src/farmbench/tools/registry/machinery-logistics.ts` (271-305) | source-verified | Gap |

## Trace

`calibrate_equipment {kind:'sprayer'}` -> stamp -> worker pay. Spray completion -> `boundMachine.calibrationDays['sprayer']` -> `calibrationOverdue` -> applied rate `rate * (1 + error)`. Night -> extra chemical posting + notice.

## Source-verified specifics and gaps

- The overdue debit reaches both chemical cost and crop effect (source-verified).
- The starting-fleet sprayer is never stamped and is therefore exempt from the over-apply/overlap debit until it is calibrated once (S60-01, corrected).
- Overlap is computed from RTK kit presence rather than a persisted lapse state (S60-03).
- Over-application is charged twice (Night cash waste plus completion inventory value) while overlap is never removed from inventory (NEW-01).
