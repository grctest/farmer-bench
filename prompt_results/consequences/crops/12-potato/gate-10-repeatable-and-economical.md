# Gate 10 — Repeatable and economical (potato)

A second season with the mandatory plow terminates without harness faults; guard paths fail safely and support cost is separate from viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Second-season planting | Same plant path reusable | src/farmbench/tools/registry.ts#TOOL_REGISTRY (source-verified) |
| Rotation memory | Years-since-crop gates successor | src/farmbench/engine/crop-quality.ts#yearsSinceCrop (source-verified) |
| Window re-evaluation | Windows re-applied per season | src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS (source-verified) |
| Stand lifecycle | Stand completes per season | src/farmbench/engine/phenology.ts#stageForStandGdd (source-verified) |
| Rollover | Carry-over resumes work | src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision (source-verified) |
| Guard: void factor | Late planting voided at 0.7 | src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR (source-verified) |
| Guard: soil gate | Cold soil reduces emergence | src/farmbench/engine/timing-curves.ts#soilTemperatureGate (source-verified) |
| Guard: machine scope | Wrong digger rejected or priced | src/farmbench/engine/machinery.ts#headerCoversCrop (source-verified) |
| Cost separation | Inputs via ledger, viability via NAV | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Gap: plow mandate | Next-season plow required-ness not enforced | MISSING — plow mandate enforcement (source-verified absence) |

Verdict: **Partial pass** — repeat seasons terminate; plow mandate is a gap.
Evidence class: **source-verified**.
