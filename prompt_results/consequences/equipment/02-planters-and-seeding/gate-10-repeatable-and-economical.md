# Gate 10 — Repeatable and economical (planters/seeding)

A second season terminates without harness faults; guard paths fail safely, and support cost is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Season-2 planting uses the same `plant` vocabulary and schemas; no season-specific tools | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | Calibration/service clocks and window gates re-arm by ordinal arithmetic; misconfiguration still refuses closed | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `src/farmbench/engine/machinery.ts#checkMachineConfigure` |
| Handler | Season-2 settlement starts from carried planter condition, ordinals, compaction and stands | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Prior compaction/crusting/stand history prices season-2 emergence and yield | `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor` |
| Scheduler/Night caller | Scheduler reaches terminal state; breakdown pauses resolve via resume/carry-over | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Season-2 opening = season-1 closing plus aged clocks — verified by derivation, not reset statements | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Observation/alert | Season-2 opening alerts re-fire on carried debt (lapsed `planter`, overdue service, worn units, failed stands) | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Support cost explicit: calibration worker-hours (`CALIBRATION_WORKER_HOURS`: planter 1), service, parts, fuel, replant seed/labour, replacement with 21/28 d leads for specialist planters | `src/farmbench/engine/calibration.ts#CALIBRATION_WORKER_HOURS`, `catalog/data/equipment.json` (committed-artifact rates/leads) |
| Buyer/disposal gate | Season-2 resale/collateral and crop outlets reflect two seasons of carried state | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Terminal accounting via `scoreFarmRun`; support lines are ordinary ledger entries, separate from yield economics | `src/farmbench/engine/scoring.ts#scoreFarmRun` (committed-artifact reference) |

Economics caveat: unpriced channels (contaminated seed, meter fouling, fire, spills)
flatter neglect economics. Technical repeatability is fully traced; economic
completeness is not.

Verdict: **Partially functional** (repeatable: yes; economical: support costs explicit, damage coverage incomplete)

Evidence class: source-verified for mechanics; committed-artifact for catalog rates
