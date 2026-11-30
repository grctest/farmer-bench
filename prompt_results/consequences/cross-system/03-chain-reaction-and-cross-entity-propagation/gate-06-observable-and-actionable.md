# Gate 06 — Observable and actionable

Observation names origin, severity, affected ids, deadline, and enablingTool before the cascade is terminal.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Observation built per entity | `src/farmbench/engine/observe.ts#buildObservation` |
| Schema | Day prompt carries cascade alerts | `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Registration | Enabling-tool map resolves codes | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Handler | Deadlines published per notice | `src/farmbench/engine/observe-alerts.ts#namedDeadlines` |
| Engine mutation | Herd hop projection names ids | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Scheduler caller | Field hop projection names windows | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` |
| Persisted state | Nearest sensitive neighbour resolved | `src/farmbench/engine/community.ts#nearestSensitiveNeighbour` |
| Observation | Environmental readiness names actions | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` |
| Buyer gate | Gate names its enabling tool | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Settlement | MISSING — per-hop lead-time proof | MISSING — per-hop lead-time proof |

Verdict: Partial. Each hop is disclosed; proof that every hop precedes irreversibility is incomplete. Evidence class: source-verified.
