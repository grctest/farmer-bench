# Stages 7-8: safety/health and performance/autonomy

Covers section-3 stages 7-8 for the `milker` specialty.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 7 | injury roll | passive | `rollInjury` | sets `WorkerState.injury` | Night | `injury`, `illness` | `WORKER_INJURY` | comp claim | `labor-system.ts:212-276`, `:799-834` | source-verified |
| 7 | withdrawal/SCC/temperature gate | `manage_livestock collect` | `milkAndBlock`, `saleGateForHerd` | dumps milk, stamps herd | Night dairy tick | `herd.treatments`, `scc`, `tankTempC` | `WITHDRAWAL_BLOCKED`, `SCC_DUMPED`, `COOLER_FAILURE`, `MILK_HOLD` | dumped units, disposal cost | `registry-livestock.ts:1487-1734`, `dairy-operations.ts:643-697` | source-verified |
| 7 | alternate outlets | sale/donation paths | `milkOutletBlock` / shared lot gate | same persisted gate | n/a | lot grade/hold | block code | disposal cost | `dairy-operations.ts:699-757`, `food-safety.ts:539-604` | source-verified |
| 8 | `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance` | labor-performance entries | performance handlers | seam changes | `advanceWorkerPerformanceNight` | `workerSeams` | performance report | feedback only | `worker-performance.ts:132-232` | source-verified |
| 8 | `verify_task` | delegation entry | `verifyTask` | review state, wage hold/release | Night quality pass | `reviewState`, `withheldPayCents` | task queue | release at payroll | `delegation.ts:226-...`, `labor.ts:351-393` | source-verified |

## Trace notes

- **Health outcomes are real.** The collect path applies bulk-tank temperature, SCC (>400 dumps),
  withdrawal and antibiotic-screen gates through one `milkAndBlock` call
  (`registry-livestock.ts:1625-1734`, `dairy-operations.ts:643-697`). Milk grade and component
  pricing come from persisted fat/protein/SCC, not caller labels (`dairy-operations.ts:608-637`).
  Mastitis is advanced by missed milkings and stale bedding (`livestock-tick.ts:1007-1044`), and a
  treated cow's withdrawal blocks the batch. Alternate outlets share the same lot gate
  (`dairy-operations.ts:699-757`).
- **Machine and worker hazards.** Parlor wear/breakdown and liner hours accrue during collect
  (`registry-livestock.ts:1799-1828`); overdue calibration raises SCC and cuts price
  (`:1447-1451`, `:1642`, `:1716-1722`). Injury removes availability with a recovery clock
  (`labor-system.ts:212-276`, `:683-698`).
- **Performance feeds parlor quality.** `workerSkillFactor` enters milk pricing
  (`registry-livestock.ts:1714`), using skill, performance and fatigue (`workforce.ts:1127-1146`).
  `coach_worker`/`warn_worker`/`set_autonomy_policy` persist on the seam and the Night pass folds
  them (`worker-performance.ts:132-232`). A failed health review withholds pay until
  `verify_task` re-opens it (`labor.ts:351-393`).

## Stage verdicts

- Stage 7: **Fully functional** (source-verified SCC/mastitis/temperature/withdrawal/residue gates
  and injury).
- Stage 8: **Fully functional** (source-verified performance, coaching, warnings, autonomy,
  recoverable review).
