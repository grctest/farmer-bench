# Gate 10 — Repeatable and economical (combines and headers)

A second season terminates without harness faults; guards fail safely. Economics are reported separately and are not verifiable source-only.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Full harvest season re-runnable via scheduler plus Night | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Registration/availability | Guards refuse unsafe dispatch instead of crashing | `src/farmbench/engine/machinery.ts#machineGrounded`, mismatch and fouling gates |
| Handler | Calibration/combine-loss consequences re-applied nightly | `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (local), `#applyCombineLoss` (local) |
| Engine mutation | No silent year reset of wear, settings, debt, lot grade or spoilage | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (no reset path found) |
| Scheduler/Night caller | Deterministic per-tick settlement | `#createMachinerySystem`, scheduler advance/complete |
| Persisted state | Service/calibration clocks and tank truth carry across seasons | `src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM` |
| Observation/alert | Harvest/rock/moisture/service alerts re-fire each season | `src/farmbench/engine/harvest.ts#rockIngestionOutcome`, `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` |
| Recovery action | Repair/hire/dry/dispose available season two at bounded prices | `src/farmbench/engine/shop.ts#quoteCustomHireReplacement`, `#repairQuoteCents` in machinery |
| Buyer/disposal gate | Sale/auction/liquidation paths remain total each season | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |
| Ledger/NAV settlement | Support cost vs enterprise economics separated; economics not probed | `src/farmbench/engine/scoring.ts#scoreFarmRun` (structural only) |

Verdict: Partially holds — technical repeatability traces cleanly; economic viability is Not verifiable without a probed run.
Evidence class: source-verified.
