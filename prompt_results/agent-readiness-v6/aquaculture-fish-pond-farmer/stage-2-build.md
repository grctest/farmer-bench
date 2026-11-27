# Stage 2 — Build

Stage verdict: **Fully functional by source**.

## Scope

`build_fish_pond fieldId=... acres=...`; owned/unoccupied field, capital/structure posting, unique ids, NAV, enabling tool.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `build_fish_pond fieldId=... acres=...`; owned/unoccupied field, capital/structure posting, unique ids, NAV, enabling tool. | source-verified |
| Reachable | `build_fish_pond` at order 149, domain livestock, phase M/A/E, requires `fieldId`/`acres` (crop-animal-expansion.ts:417). | source-verified |
| Executed | Registered once; returns `stock_fish_pond` as the enabling tool on success. | source-verified |
| Effective | `buildFishPond` validates finite positive acres, field existence, `parcel.tenure === 'owned'`, `energyUse`/`enterpriseUse`, duplicate pond and capacity, then posts capital. | source-verified |
| Observable/recoverable | Success data names `pondId`, `acres` and `enablingTool: 'stock_fish_pond'`. | source-verified |
| Settled/durable | Debits `equipment`, credits `cash`, appends a NAV structure with resale basis = capital. | source-verified |
| Repeatable/economical | Build a pond on an owned, unoccupied field; assert pond, structure, capital posting and the `stock_fish_pond` hint. / Build on a leased field, an energy field or an already-ponded field; assert `FIELD_NOT_OWNED`/`FIELD_UNAVAILABLE`/`FIELD_ALREADY_PONDED` with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** `build_fish_pond fieldId=... acres=...`; owned/unoccupied field, capital/structure posting, unique ids, NAV, enabling tool.
- **Registration and availability predicate:** `build_fish_pond` at order 149, domain livestock, phase M/A/E, requires `fieldId`/`acres` (crop-animal-expansion.ts:417).
- **Handler:** Registered once; returns `stock_fish_pond` as the enabling tool on success.
- **Engine mutation:** `buildFishPond` validates finite positive acres, field existence, `parcel.tenure === 'owned'`, `energyUse`/`enterpriseUse`, duplicate pond and capacity, then posts capital.
- **Scheduler / Night caller:** No Night dependency for construction; the resulting pond activates the aquaculture domain.
- **Persisted state and invariants:** Pond id is deduplicated against structures and ponds; `assertExpansionState` caps and validates ponds.
- **Observation / alert:** Success data names `pondId`, `acres` and `enablingTool: 'stock_fish_pond'`.
- **Ledger / NAV / settlement:** Debits `equipment`, credits `cash`, appends a NAV structure with resale basis = capital.

Exact source symbols: src/farmbench/engine/animal-enterprises.ts#buildFishPond; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState; src/farmbench/engine/ledger.ts#postLedgerEntry.

## Positive path

Build a pond on an owned, unoccupied field; assert pond, structure, capital posting and the `stock_fish_pond` hint.

## Negative / guard path

Build on a leased field, an energy field or an already-ponded field; assert `FIELD_NOT_OWNED`/`FIELD_UNAVAILABLE`/`FIELD_ALREADY_PONDED` with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
