# Stage 1: Orientation

Observation must surface the active-domain set, per-domain opportunity entries
and enabling tools before the agent acts.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `buildObservation` includes `domains` and `capabilities` (engine/observe.ts:3240-3241) |
| Reachable | Pass | Called every observation |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | `activeDomains(state)` derives from live state (engine/active-domains.ts:11-34) |
| Observable | Pass | Dispatcher also reports `activeDomains` (runner/dispatcher.ts:1185) |
| Settled | Pass | Pure derivation |
| Repeatable | Pass | Deterministic |

## Trace

- Tool/schema: observation payload fields `domains`, `capabilities`, `systems`.
- Registration/availability: `buildObservation` in
  `src/farmbench/engine/observe.ts`.
- Handler: `activeDomains` and `domainCapabilityMap`.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads livestock, apiary, machinery, structures,
  manure plan and aquaculture ponds (active-domains.ts:11-34).
- Observation/alert: domains plus capability notes.
- Ledger/NAV: none.
- Source symbols: `activeDomains`, `domainCapabilityMap` in
  `src/farmbench/engine/active-domains.ts`.
- Evidence class: source-verified.

## Notes

Per-domain opportunity entries are not part of `buildObservation`; they are
rendered into the provider prompt from `visibleProfitOpportunities`
(engine/profit-opportunities.ts:924, providers/prompt.ts:355). The agent sees
them at the prompt layer, not in the observation JSON.
