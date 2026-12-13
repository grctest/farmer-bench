# Stage 5 - Domain slices

## Contract

`lat.md/state-model.md#Active domains` and `lat.md/tools.md#Observations`:
`domains` is the active-enterprise-domain list derived from state presence, and
each active domain should have an observation slice.

## What works (source-verified)

`src/farmbench/engine/active-domains.ts#activeDomains` (lines 11-35) derives:

| Domain | Trigger | Observation slice |
| --- | --- | --- |
| `farm` | always | whole observation |
| `livestock` | any herd | `herds`, `readiness.herdCare`, `parlourCrew` |
| `apiary`, `bees` | any colony | `apiary` |
| `machinery` | any machine | `infrastructure.machines` |
| `storage` | any structure | `storage`, `infrastructure.structures` |
| `manure` | filed MMP | `manureReadiness` |
| `aquaculture` | any pond | `ponds` |

Every listed domain with a real enterprise has a corresponding slice, so the
forward direction (domain -> slice) holds for the entries the list knows.

## What is broken or missing

- **F-04 (Medium) - the list is a closed legacy set, not a state-derived
  inventory.** Many active seams have observation slices but no domain entry:
  `extendedSystems.coop` -> `coop` (`observe.ts:3823-3878`),
  `infoNetwork` -> `info` (`observe.ts:3430-3525`), `marketRhythm` ->
  `marketReport` (`observe.ts:3562-3577`), `diversified` -> `diversified`
  (`observe.ts:3886-3894`), `reputation` (`observe.ts:3879`),
  `neighbours` -> `externalities.neighbours` (`observe.ts:2716-2726`),
  `valueAdded` (`observe.ts:3954-3958`), `postharvest` (`observe.ts:3961`),
  `water` (read via `get_water_status`), `climate` (`observe.ts:3917`).
  `activeDomains` never reads any of those seams, so an agent that treats
  `domains` as the complete active-domain list is misled.
- `domainCapabilityMap` (`active-domains.ts`, lines 49-107) covers only
  livestock, apiary, machinery, storage, manure, aquaculture and a generic
  `extendedSystems` bucket; the capability map cannot distinguish which
  extended domain is present versus misconfigured.
- The opportunity pipeline does **not** consume `domains` at all:
  `visibleProfitOpportunities` ranks by `opportunityRelevance`, which reads
  state seams directly (`engine/profit-opportunities.ts`, lines 748-960). The
  documented "newly active domains rotate into view" is therefore a proxy via
  relevance, not a domain-driven mechanism (see the opportunity-rotation audit).

## Evidence

| Claim | Source |
| --- | --- |
| Domain derivation | `active-domains.ts:11-35` |
| Capability map | `active-domains.ts:49-107` |
| Slices for unlisted seams | `observe.ts:3430-3525,3562-3577,3823-3894,3954-3961` |
| `domains` published | `observe.ts:3668-3669` |
| No domain use in opportunities | `profit-opportunities.ts:748-960,1031-1066` |

Pivot-season rotation: **not re-probed**.
