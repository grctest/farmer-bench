# Gate 4 — Propagating

**Verdict: pass.**

Alerts and projections name the affected entities reached by the real coupling path.

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_observation`; domain read tools |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#herdDecisionProjection`, `#pestForecastAlerts`, `#postharvestAlerts`, `#perennialPaybackAlerts` |
| Scheduler/Night caller | observation per phase |
| Persisted state | affected field/herd/lot ids |
| Observation/alert | alerts carry affected ids in `data` |
| Recovery action | enabling tool per alert |
| Buyer/disposal gate | sale gate reads the same ids |
| Ledger/NAV settlement | n/a |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Evidence class | source-verified |

Notes: decision projections are per-entity (`fieldDecisionProjection`,
`herdDecisionProjection`) rather than a single aggregate row.
