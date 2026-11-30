# Gate 06 — Observable and actionable

Due-work and deadline observations disclose the missed action, severity, ids, and enablingTool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Observation built from persisted state | `src/farmbench/engine/observe.ts#buildObservation` |
| Schema | Day prompt carries observation | `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Registration | Enabling-tool map resolves codes | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Handler | Deadlines published per notice kind | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Engine mutation | Herd projection names ids and actions | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Scheduler caller | Reserve alerts name cover shortfall | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` |
| Persisted state | Tank-dump notice carries deadline | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Observation | Safe temperature threshold published | `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_SAFE_MAX_C` |
| Buyer gate | Sale gate names enabling recovery tool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Settlement | Waste duty notice carries fine amount | `src/farmbench/engine/waste-system.ts#noticeFineCents` |

Verdict: Pass. Evidence class: source-verified.
