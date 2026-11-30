# Gate 06 — Observable and actionable

Disease, withdrawal, and food-safety observations disclose severity, ids, deadline, and enablingTool before sale or death.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Observation built from state | `src/farmbench/engine/observe.ts#buildObservation` |
| Schema | Day prompt carries alerts | `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Registration | Enabling-tool map resolves | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Handler | Deadlines published | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Engine mutation | Herd projection names disease ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Scheduler caller | Diagnostic action queued | `src/farmbench/engine/care.ts#recordHerdDiagnostic` |
| Persisted state | Honey grade disclosed | `src/farmbench/engine/apiary-quality.ts#honeyGrade` |
| Observation | Tank and milk alerts name deadlines | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Buyer gate | Gate names enabling tool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Settlement | Fine notice carries amount | `src/farmbench/engine/waste-system.ts#noticeFineCents` |

Verdict: Pass. Evidence class: source-verified.
