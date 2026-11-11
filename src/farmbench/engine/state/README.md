# Farm State

| File                                           | Implemented feature                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [advanced-systems-state.ts](./advanced-systems-state.ts) | Holds optional advanced-systems state: run-config, negotiation, delegation, options, competitors, baselines, climate, genetics, ecosystem, and shocks. |
| [canonical.ts](./canonical.ts) | Builds versioned canonical envelopes, digests, and round-trips for domain models. |
| [catalog-reference.ts](./catalog-reference.ts) | Proves state holds catalog identity without embedding catalog objects. |
| [foundation-seams.ts](./foundation-seams.ts) | Defines foundation seams for future waves: shapes and whitelists only with bounded placeholders. |
| [herd-care-state.ts](./herd-care-state.ts) | Holds herd feed/water quality, movement, mineral, and disease care state. |
| [invariants-advanced-systems.ts](./invariants-advanced-systems.ts) | Validates optional advanced-systems state. |
| [invariants-community.ts](./invariants-community.ts) | Validates neighbour, reputation, and care-ledger invariants. |
| [invariants-extra.ts](./invariants-extra.ts) | Validates scheduled items, conditions, and certifications. |
| [invariants-foundation.ts](./invariants-foundation.ts) | Validates optional foundation seams. |
| [invariants-livestock.ts](./invariants-livestock.ts) | Validates livestock depth, husbandry, colonies, and pollination contracts. |
| [invariants-sensing-marketing-water.ts](./invariants-sensing-marketing-water.ts) | Validates sensing, marketing, and water optional state. |
| [invariants-waste.ts](./invariants-waste.ts) | Validates waste collection and spill records. |
| [invariants.ts](./invariants.ts)               | Validates cross-domain state consistency, including soil-test metadata and compliance filings.                                       |
| [manure-invariants.ts](./manure-invariants.ts) | Validates manure application record arithmetic and tick-derived dates.                                                               |
| [model-canonical.ts](./model-canonical.ts) | Provides per-domain canonical envelopes, encoding, hashing, and round-trips. |
| [nav.ts](./nav.ts)                             | Computes net asset value and related opening/closing balance-sheet measures.                                                         |
| [opening-scenarios.ts](./opening-scenarios.ts) | Provides the optional seed-varied opening pack; `standard` stays byte-identical to `buildStartingState`. |
| [realism-contracts.ts](./realism-contracts.ts) | Freezes realism contracts (zones, grids, coverage, cohorts, animals) as read-only. |
| [types.ts](./types.ts)                         | Shared types for land, fields, machinery, inventory, finance, animals, manure application records, events, and aggregate farm state. |

These modules define and guard the data boundary used by simulation systems and persistence. The state model is intentionally typed and validated, while domain transitions remain in `engine/` modules.

**Plan fit:** M3 in [Plan 18](../../../../plans/18-programming-todo-plan.md), state/effect contracts in [Plan 17 §§4.1 and 4.6](../../../../plans/17-implementation-spec.md), and canonical opening NAV/bankruptcy rules in [Plan 24 §§4–5](../../../../plans/24-canonical-spec.md).
