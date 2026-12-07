# Stage 3 — Fan-in

Trace how `buildObservation` merges the feeds into one alert list.

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `Observation.alerts` (observe.ts:3511) |
| Reachable | Pass | built every round |
| Executed | Not re-probed | — |
| Effective | Pass | `[...allAlerts, ...cashFlowAlerts, ...domainObservationAlerts, ...copperRiskAlerts]` |
| Observable/recoverable | Pass | sorted list returned |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | deterministic sort |

- Merge site: observe.ts:3511-3519.
- No cap/slice after the merge; only the sort `alertPriority || byId`.
- Source symbol: `src/farmbench/engine/observe.ts#buildObservation`.
- Evidence class: source-verified.
