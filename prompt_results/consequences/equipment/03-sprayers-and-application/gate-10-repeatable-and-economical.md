# Gate 10 — Repeatable and economical (sprayers and application)

A second season terminates without harness faults; guard paths fail safely. Economics are reported separately and are not verifiable source-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full spray season re-runnable via scheduler plus Night | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Registration/availability | Guards refuse unsafe dispatch instead of crashing | `src/farmbench/engine/machinery.ts#machineGrounded`, label/tank-mix gates |
| Handler | Calibration consequences re-applied nightly from ordinals | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (local) |
| Engine mutation | No silent year reset of residue, resistance, carryover, REI, wear or debt | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (no reset path found) |
| Scheduler/Night caller | Deterministic per-tick settlement | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder`, `#createMachinerySystem` |
| Persisted state | Resistance stamps and hygiene records carry across seasons | `src/farmbench/engine/application-constraints.ts#resistanceStampAfterPass`, `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` |
| Observation/alert | Label/hygiene/service alerts re-fire each season | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/calibration.ts#calibrationOverdue` |
| Recovery action | Cleanout, disposal, repair, hire available season two at bounded prices | `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`, `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` |
| Buyer/disposal gate | Sale/auction/liquidation paths remain total each season | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support cost vs enterprise economics separated; economics not probed | `src/farmbench/engine/scoring.ts#scoreFarmRun` (structural only) |

Verdict: Partially holds — technical repeatability traces cleanly; economic viability is Not verifiable without a probed run.
Evidence class: source-verified.
