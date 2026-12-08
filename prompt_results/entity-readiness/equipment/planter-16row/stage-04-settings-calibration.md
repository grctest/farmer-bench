# Stage 04 - Settings and calibration

**Stage question:** Is calibration due every 365 days / 1 h; do the calibration authorities make overdue real; does the overdue penalty reach the stand across the larger acreage; does a fresh planter give the correct population; is the 1 h cost posted once per interval?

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
| Planter 365 d / 1 h | `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` (87), `#CALIBRATION_WORKER_HOURS` (69) | source-verified | Confirmed |
| 12% seed error / squared emergence | `#planterSeedErrorPct`, `#unevenEmergencePenaltyPct` | source-verified | Confirmed |
| Consumed by stand creation | `src/farmbench/engine/crop-completion.ts` lines 909-941 | source-verified | Confirmed |
| `PLANTER_UNCALIBRATED` notice | `src/farmbench/engine/machinery-system.ts` lines 1264-1277 | source-verified | Confirmed |
| Bought 16-row stamped at purchase | `src/farmbench/tools/registry/machinery.ts#deliveredCalibrationDays` (332-347) | source-verified | Confirmed |
| No once-per-interval guard | `src/farmbench/tools/registry/machinery-logistics.ts` lines 271-305 | source-verified | Gap |

## Trace

`calibrate_equipment` -> stamp -> worker pay. Completion -> `calibrationOverdue` -> population/quality penalty over every planted acre.

## Source-verified specifics and gaps

- The overdue penalty scales with acres planted, so a wrong calibration on a 9 ac/h day is penalised across the whole block (source-verified).
- Because `planter_16row` is not in the starting fleet and purchase stamps `planter`, the NEW-CAL-DEBT issue does not apply here (unlike the 8-row unit).
- Repeated calibration is not blocked when current (Low).
- Enhancement pass: the purchase stamp (`planter`) makes the unconditional tyre check fire (`machinery-system.ts:1401-1411`) while the planter mapping omits `tyres` (`machinery-logistics.ts:99`), so `TYRES_UNCALIBRATED` is emitted and cannot be cleared (NEW-02; source-verified). The `calibration_kit` option is also a no-op because the same stamp is applied with or without it (`registry/machinery.ts:1223-1233`) (NEW-01).
