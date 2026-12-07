# Stage 7: Invisible-domain check

Flag an active domain stored in state with no validator, no opportunity or no
night effect.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `domainCapabilityMap` (active-domains.ts:49-107) |
| Reachable | Pass | Included in observation (observe.ts:3241) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Partial | Map omits `farm` and `bees` |
| Observable | Pass | Capability rows carry `enabled`, `present`, `note` |
| Settled | Pass | Derived |
| Repeatable | Pass | Deterministic |

## Trace

- Tool/schema: `capabilities` observation rows.
- Registration/availability: `domainCapabilityMap`.
- Handler: checks `activeDomains(state).includes(domain)` against presence
  (active-domains.ts:52-106).
- Engine mutation: none.
- Scheduler/Night caller: `assertDomainCapabilities` (110-118) can throw when
  enabled but absent.
- Persisted state/invariants: reads the same state fields.
- Observation/alert: capability notes.
- Ledger/NAV: none.
- Source symbol: `domainCapabilityMap`.
- Evidence class: source-verified.

## Flagged domains

- `bees`: returned by `activeDomains` with `apiary`, but absent from the
  capability map, so `assertDomainCapabilities` never checks it (10-F2).
- `manure`: enabled and present, but no opportunity and no night branch in the
  audited seam (10-F1, 10-F3).
- `aquaculture`: enabled and validated, but no night branch in the audited
  seam (10-F1).
