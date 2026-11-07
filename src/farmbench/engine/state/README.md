# Farm State

| File                                           | Implemented feature                                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| [types.ts](./types.ts)                         | Shared types for land, fields, machinery, inventory, finance, animals, manure application records, events, and aggregate farm state. |
| [invariants.ts](./invariants.ts)               | Validates cross-domain state consistency, including soil-test metadata and compliance filings.                                       |
| [manure-invariants.ts](./manure-invariants.ts) | Validates manure application record arithmetic and tick-derived dates.                                                               |
| [nav.ts](./nav.ts)                             | Computes net asset value and related opening/closing balance-sheet measures.                                                         |

These modules define and guard the data boundary used by simulation systems and persistence. The state model is intentionally typed and validated, while domain transitions remain in `engine/` modules.

**Plan fit:** M3 in [Plan 18](../../../../plans/18-programming-todo-plan.md), state/effect contracts in [Plan 17 §§4.1 and 4.6](../../../../plans/17-implementation-spec.md), and canonical opening NAV/bankruptcy rules in [Plan 24 §§4–5](../../../../plans/24-canonical-spec.md).
