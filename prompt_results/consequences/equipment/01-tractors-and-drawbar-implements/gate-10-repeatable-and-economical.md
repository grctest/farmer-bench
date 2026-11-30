# Gate 10 — Repeatable and economical (tractors/tillage)

A second season terminates without harness faults; guard paths fail safely, and support cost is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Season-2 tillage/transport uses the same work-order vocabulary; no season-specific tools | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | Service/calibration clocks and `lastTillageYearIndex/Day` re-arm by ordinal arithmetic; guards fail closed (`IMPLEMENT_INCOMPATIBLE`, grounded rate 0) | `src/farmbench/engine/calibration.ts#calibrationOverdue`, `src/farmbench/engine/machinery.ts#machineWorkRateFactor` |
| Handler | Season-2 wear starts from carried condition/hours, not reset baselines | `src/farmbench/engine/machinery.ts#applyMachineWear` |
| Engine mutation | Deep compaction and rooting-depth effects from season 1 persist into season-2 tillage and planting settlement | `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` |
| Scheduler/Night caller | Scheduler reaches terminal state; paused orders from breakdown resolve via resume/carry-over, not stuck queues | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Second-season opening state = first-season closing state plus aged clocks and worn soil — verified by derivation, not reset statements | `src/farmbench/engine/machinery.ts#machineHoursUntilService` |
| Observation/alert | Alerts re-fire on carried debt (overdue service, lapsed calibration, low condition) at season 2 opening | `src/farmbench/engine/observe-alerts.ts` |
| Recovery action | Support cost is explicit: service, calibration worker-hours (`CALIBRATION_WORKER_HOURS`), parts, fuel burn 7/14/26 L/h by tractor, lead times 0-21 days | `src/farmbench/engine/calibration.ts#CALIBRATION_WORKER_HOURS`, `catalog/data/equipment.json` (committed-artifact rates) |
| Buyer/disposal gate | Season-2 resale/collateral reflects two seasons of carried wear | `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Terminal accounting via `terminalNavAssessment` / `scoreFarmRun`; support lines are ordinary ledger entries, separate from yield economics | `src/farmbench/engine/scoring.ts#computeNav` (committed-artifact reference) |

Economics caveat: unpriced damage channels (cleaning, contamination, spills, fire) flatter
neglect economics — a grower who never cleans or who runs bad fuel pays nothing in the
current build. Technical repeatability is fully traced; economic completeness is not.

Verdict: **Partially functional** (repeatable: yes; economical: support costs explicit, damage coverage incomplete)

Evidence class: source-verified for mechanics; committed-artifact for catalog rates
