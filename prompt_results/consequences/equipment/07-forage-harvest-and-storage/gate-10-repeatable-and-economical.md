# Gate 10 — Repeatable and economical

A second season terminates without harness faults; guards fail safely and support cost is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full cut/rake/bale/store/feed/repair cycle re-runnable next season | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Scope, configure, calibration, and fuel-reserve guards fail safely | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve` |
| Handler | Range guards throw on bad moisture, hours, rates, and quantities | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` |
| Engine mutation | Bounded wither/rot/combustion curves cannot mint kg or cash on repeat | `src/farmbench/engine/forage.ts#advanceForageNight` |
| Scheduler/Night caller | Tick runner advances seasons deterministically from persisted state | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Wear, calibration, lay-up, lot damage, and cover legacy carry forward | `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` |
| Observation/alert | Season-two alerts recompute from carried state | `src/farmbench/engine/forage.ts#forageAlerts` |
| Recovery action | MISSING — roller/mulcher cleaning between crops has no removal seam, so residue cost is understated | MISSING — see F-07-04 |
| Buyer/disposal gate | Resale/auction paths remain available on aged implements | `src/farmbench/engine/machinery.ts#resaleValueAtCondition` |
| Ledger/NAV settlement | Scoring separates technical support from cash viability | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

Verdict: Partially functional

Evidence class: source-verified
