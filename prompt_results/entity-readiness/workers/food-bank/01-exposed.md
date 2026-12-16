# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog identity | `neighbour-foodbank` 'Milltown Food Bank', kind food_bank, 3.1 km south, standing 50 (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Donation eligibility from kind | `DONATION_COUNTERPARTY_KINDS = ['food_bank','town']` and `counterpartyKindForNeighbour` (`src/farmbench/engine/community.ts:94-113`) | source-verified |
| No caller label trust | kind is read from catalog, not the request | source-verified |

## Trace

- Tool: donation action / `trade_with_neighbour`
- Registry: community/observe entries
- Symbols: `counterpartyKindForNeighbour`
- Class: source-verified

## Assessment

Pass.
