# Gate 10 — Repeatable and economical (pumpkin)

A second pumpkin season reaches a terminal state without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second-season planting | Same plant path reusable next year | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Window re-evaluation | Calibrated windows re-applied per season | src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS (source-verified) |
| Stand lifecycle | Stand completes/terminates each season | src/farmbench/engine/phenology.ts#stageForStandGdd (source-verified) |
| Year rollover | Carry-over resumes work across boundary | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Guard: void factor | Out-of-window planting voided at 0.7 factor | src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR (source-verified) |
| Guard: coverage | Final-planting coverage bounds late plant | src/farmbench/engine/timing-curves.ts#finalPlantingCoverage (source-verified) |
| Guard: soil gate | Cold soil blocks/reduces emergence | src/farmbench/engine/timing-curves.ts#soilTemperatureGate (source-verified) |
| Cost separation | Input costs post via ledger, viability via NAV | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Terminal scoring | scoreFarmRun terminates cleanly | src/farmbench/engine/scoring.ts#scoreFarmRun (source-verified) |
| Harness safety | Validation rejects bad args before mutation | src/farmbench/runner/tool-validation.ts#validateToolArgs (source-verified) |

Verdict: **Pass** — repeat seasons terminate; guards fail safely on static reading.
Evidence class: **source-verified**.
