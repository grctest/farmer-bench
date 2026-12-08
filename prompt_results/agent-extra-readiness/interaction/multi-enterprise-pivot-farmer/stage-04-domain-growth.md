# Stage 4 — Domain growth

Trace `activeDomains` and `domainCapabilityMap`; do the livestock, bee, machinery and land domains and capabilities actually appear?

## Verdict: Partial

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | observation fields `domains`, `capabilities` |
| Registration/availability | `observe.ts:3240-3241` |
| Handler | `activeDomains`, `domainCapabilityMap` |
| Engine mutation | none (derived) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | reads `livestock`, `apiary`, `machinery`, `structures`, manure plan, aquaculture ponds (never `land`) |
| Observation/alert | `domains`, `capabilities` |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/active-domains.ts:11-35`, `49-107` |
| Evidence class | source-verified |

## Trace

`activeDomains` adds `livestock` when `state.livestock.length > 0`, `apiary` and `bees` when apiary colonies exist, `machinery` when machines exist, `storage` for structures, `manure`, `aquaculture` (`active-domains.ts:11-35`). So livestock, bee and machinery purchases do grow the set.

Two gaps:

- **No land domain.** `buy_land` adds parcels to `state.land.parcels`, but `activeDomains` never inspects `state.land`, so the domain set does not change (finding MEP-M1).
- **Capability map incomplete.** `domainCapabilityMap` has rows for livestock, apiary, machinery, storage, manure, aquaculture and extendedSystems (`active-domains.ts:54-106`) but no `bees` row (and no `land`), even though `activeDomains` returns `bees`. The `bees` value also has no tool prerequisite consumer (no tool declares `prerequisite: 'bees'`), so it is an alias with no live reader (finding MEP-M2).
