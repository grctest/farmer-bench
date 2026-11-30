# Gate 10 — Repeatable and economical (tractors and drawbar implements)

A second season reaches terminal state without harness faults; guard paths fail safely. Economic viability is reported separately and is not verifiable source-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full till season re-runnable via work-order plus Night pipeline | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Registration/availability | Guards refuse unsafe dispatch instead of crashing | `src/farmbench/engine/machinery.ts#machineGrounded`, lay-up and fouling gates |
| Handler | Calibration consequences re-applied each Night from ordinals | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (local) |
| Engine mutation | Year rollover preserves wear/clocks/debt without silent reset | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (no reset path found) |
| Scheduler/Night caller | Scheduler plus Night settle deterministically per tick | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#createMachinerySystem` |
| Persisted state | 100 h / 500 km service clocks carry across seasons | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM` |
| Observation/alert | Overdue/service/cold alerts re-fire each season from persisted state | `src/farmbench/engine/machinery.ts#machineServiceOverdue`, `#coldStartFailureRisk` |
| Recovery action | Shop/repair/hire remain available in season two at same bounded prices | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `#repairQuoteCents` in machinery |
| Buyer/disposal gate | Sale/auction/fornced-liquidation paths remain total each season | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support-cost vs enterprise economics separated; economics not probed | `src/farmbench/engine/scoring.ts#scoreFarmRun` (structural only, no live run) |

Verdict: Partially holds — technical repeatability traces cleanly; economic viability is Not verifiable without a probed run.
Evidence class: source-verified.
