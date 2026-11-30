# Gate 06 — Observable and actionable

Observation names cause, severity, affected ids, deadline, and an enablingTool before loss is irreversible.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Status tools expose due work before deadlines | `src/farmbench/engine/observe.ts#buildObservation` |
| Schema | Day prompt carries the observation payload | `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Registration | Enabling-tool map resolves codes to tools | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Handler | Deadlines published per notice kind | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Engine mutation | Herd projection resolves persisted ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Scheduler caller | Field projection exposes window deadlines | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
| Persisted state | Tank-dump notice carries grade and deadline | `src/farmbench/engine/dairy-operations.ts#tankDumpNotice` |
| Observation | Environmental readiness alerts name actions | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` |
| Buyer gate | Sale gate names its enabling recovery tool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Settlement | MISSING — no single source proves every alert precedes irreversibility | MISSING — per-surface lead-time proof |

Verdict: Partial. Advisory projections share payload space with production truth. Evidence class: source-verified.
