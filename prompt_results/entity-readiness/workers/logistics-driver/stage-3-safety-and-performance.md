# Stages 7-8: safety/health and performance/autonomy

Covers section-3 stages 7-8 for the `logistics` driver.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 | injury roll | passive | `rollInjury` | sets `WorkerState.injury` | Night labor pass | `injury`, `illness` | `WORKER_INJURY` | comp claim | `labor-system.ts:212-276`, `:799-834` | source-verified |
| 7 | availability gate | dispatcher | `workerAvailable` | none | `operatorQualifiedForOperation` | worker fields | rejection | n/a | `labor.ts:452-463`, `scheduler/index.ts:312` | source-verified |
| 7 | payload / GVW / axle | `haul_load`, activation, dispatch | `haulLoadGate`, `haulComplianceVerdict` | none (refuse) | dispatch | order bushels, month, catalog | specific codes | no freight posted on refusal | `crop-haul.ts:384-449`, `scheduler/index.ts:431-502` | source-verified |
| 8 | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | labor-performance entries | performance handlers | seam performance/warnings/autonomy | `advanceWorkerPerformanceNight` | `workerSeams` | performance report | feedback only | `worker-performance.ts:132-232` | source-verified |
| 8 | `verify_task` on haul | delegation entry | haul review branch | `haulReview`, calibration outcome | Night quality pass | `workerSeams.haulReview` | task queue | no cash | `delegation.ts:236-283` | source-verified |

## Trace notes

- **Compliance gates are enforced, not displayed.** `haulLoadGate` runs before the work order and
  freight post (`logistics.ts:1092-1098`); activation and dispatch re-run
  `haulComplianceVerdict` (`registry-work-order-activation.ts:615`, `scheduler/index.ts:1134`).
  Codes are specific: `GVW_BREACH`, `PAYLOAD_EXCEEDED`, and an axle-frost code. A rejected
  activation returns before freight is charged (`logistics.ts:1159-1192`).
- **80,000 lb GVW and Feb-Apr axle limit come from state.** `CALIBRATED_MACHINERY.grossVehicleWeightLb = 80_000`,
  `springFrostAxleLimitLb.max = 15_000`, `springFrostMonths = [2,3,4]`
  (`calibrated-livestock.ts:531-541`); `axleLimitLb(month)` returns the limit only in those months
  (`:578-581`). The 25-short-ton payload is `TRUCK_PAYLOAD_SHORT_TONS = 25` (`elevator.ts:33-43`).
- **Weight conversion is crop-blind.** Both gates convert bushels with
  `DEFAULT_BUSHEL_WEIGHT_LB = 56` (`scheduler/index.ts:452`, `crop-haul.ts:416`), even though the
  elevator module documents 60 lb/bu for soybeans (`elevator.ts:42`). See LG-02.
- **Injury and performance are live.** Injury removes availability with a recovery clock; haul
  review stamps the operator seam and feeds the calibration outcome; autonomy policy governs
  whether a foreman may review (`delegation.ts:251-258`, `:322-338`).

## Stage verdicts

- Stage 7: **Partially functional** (gates enforced; crop-blind weight conversion LG-02).
- Stage 8: **Fully functional** (source-verified performance, coaching, warnings, autonomy and
  recoverable haul review).
