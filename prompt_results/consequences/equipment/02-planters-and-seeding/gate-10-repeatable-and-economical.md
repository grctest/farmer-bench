# Gate 10 — Repeatable and economical (planters and seeding)

A second season terminates without harness faults; guard paths fail safely. Economics are reported separately and are not verifiable source-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full planting season re-runnable via scheduler plus Night | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Registration/availability | Guards refuse unsafe dispatch instead of crashing | `src/farmbench/engine/machinery.ts#machineGrounded`, lay-up/fouling gates |
| Handler | Calibration consequences re-applied nightly from ordinals | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (local) |
| Engine mutation | No silent year reset of wear/clocks/seed-debt/compaction/stands | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (no reset path found) |
| Scheduler/Night caller | Deterministic per-tick settlement | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#createMachinerySystem` |
| Persisted state | Service/calibration clocks carry across seasons | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` |
| Observation/alert | Window/frost/service alerts re-fire each season | `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`, `#plantingFrostStandFails` |
| Recovery action | Repair/hire/replant available in season two at bounded prices | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `src/farmbench/engine/timing-curves.ts#replantTriggered` |
| Buyer/disposal gate | Sale/auction/liquidation paths remain total each season | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support cost vs enterprise economics separated; economics not probed | `src/farmbench/engine/scoring.ts#scoreFarmRun` (structural only) |

Verdict: Partially holds — technical repeatability traces cleanly; economic viability is Not verifiable without a probed run.
Evidence class: source-verified.
