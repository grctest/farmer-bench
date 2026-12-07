# Stage 2: Domain activation

Each real optional domain must be activatable through concrete tools and then
appear in `activeDomains` and observations.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Domain tools exist in the registry (e.g. `buy_livestock`, `build_fish_pond`, machinery tools) |
| Reachable | Pass | `activeDomains` is exported and called |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Activation is a pure function of state fields (active-domains.ts:11-34) |
| Observable | Pass | observe.ts:3240, dispatcher.ts:1185 |
| Settled | Pass | Derived, no stored flag |
| Repeatable | Pass | Same state -> same set |

## Trace

- Tool/schema: concrete domain tools (registry).
- Registration/availability: tool registry entries.
- Handler: tools mutate state; `activeDomains` reads it.
- Engine mutation: livestock array, apiary array, machines, structures, filed
  manure plan, aquaculture ponds (active-domains.ts:13-33).
- Scheduler/Night caller: `hasDomain` is used by dispatcher gating
  (runner/dispatcher.ts:18).
- Persisted state/invariants: each collection has its own invariant.
- Observation/alert: `domains` and `capabilities`.
- Ledger/NAV: domain assets enter NAV through their own structures/herds.
- Source symbol: `activeDomains` in `src/farmbench/engine/active-domains.ts`.
- Evidence class: source-verified.

## Notes

There is no separate activation record to drift: the domain set is recomputed
from state. `bees` is pushed whenever `apiary` is (active-domains.ts:16-18).
