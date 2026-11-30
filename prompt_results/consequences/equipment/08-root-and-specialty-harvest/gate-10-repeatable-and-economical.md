# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guards fail safely and support cost is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full specialist harvest/cure/cool/sell/repair cycle re-runnable next season | `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` |
| Registration/availability predicate | Scope, configure, operator-qualification, and fuel-reserve guards fail safely | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` |
| Handler | Range guards throw on bad moisture, hours, rates, and quantities | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Bounded holding/frost/decay curves cannot mint lots or cash on repeat | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | Tick runner advances seasons deterministically from persisted state | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Wear, debt, lot damage, holding clocks, clamped roots, and cooler carry forward | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |
| Observation/alert | Season-two alerts recompute from carried state | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | MISSING — specialist cleaning/sanitizing between crops has no removal seam, understating second-season cost | MISSING — see F-08-04 |
| Buyer/disposal gate | Resale/auction paths remain available on aged specialist implements | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Scoring separates technical support from cash viability | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Partially functional

Evidence class: source-verified
