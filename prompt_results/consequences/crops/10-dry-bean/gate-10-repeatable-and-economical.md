# Gate 10 — Repeatable and economical (dry bean)

A second season on the three-year rotation terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second-season planting | Same plant path reusable | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Rotation memory | Years-since-crop gates successor | src/farmbench/engine/crop-quality.ts#yearsSinceCrop (source-verified) |
| Window re-evaluation | Windows re-applied per season | src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS (source-verified) |
| Stand lifecycle | Stand completes per season | src/farmbench/engine/phenology.ts#stageForStandGdd (source-verified) |
| Rollover | Carry-over resumes work | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Guard: void factor | Late planting voided at 0.7 | src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR (source-verified) |
| Guard: soil gate | Cold soil reduces emergence | src/farmbench/engine/timing-curves.ts#soilTemperatureGate (source-verified) |
| Cost separation | Input costs via ledger, viability via NAV | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Terminal scoring | Clean terminal score | src/farmbench/engine/scoring.ts#scoreFarmRun (source-verified) |
| Harness safety | Validation rejects bad args | src/farmbench/runner/tool-validation.ts#validateToolArgs (source-verified) |

Verdict: **Pass** — repeat seasons terminate; guards fail safely on static reading.
Evidence class: **source-verified**.
