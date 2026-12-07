# Stage 2 — Alert sources

Enumerate every `*Alerts` feed the observation pulls from.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | many `*Alerts` exports across engine modules |
| Reachable | Pass | aggregated in `observe-views.ts` (allAlerts) and `observe.ts` fan-in |
| Executed | Not re-probed | — |
| Effective | Pass | feeds return typed `AlertObservation[]` |
| Observable/recoverable | Pass | each alert has id/severity/message |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | per-feed caps bound size |

- Representative feeds: `zoneBriefingAlerts`, `wildlifeAlerts`, `operationsLogAlerts`, `herdHealthAlerts`, `workforce`/`workWindowAlerts`, `securityAlerts`, `apiaryAlerts`, `manureAlerts`, `marketRhythmAlerts`, `domainObservationAlerts` (aggregator, observe-alerts.ts:2631-2646), plus `cashFlowAlerts` and `copperRiskAlerts`.
- Source symbol: `src/farmbench/engine/observe-views.ts#allAlerts`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`.
- Evidence class: source-verified.
