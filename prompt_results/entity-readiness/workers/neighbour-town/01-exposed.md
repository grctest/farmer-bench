# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog identity matches | kind town, 2.5 km south (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Donation class | `town` is in `DONATION_COUNTERPARTY_KINDS` (`src/farmbench/engine/community.ts:94-97`) | source-verified |

## Trace

- Tool: donation action
- Symbols: `counterpartyKindForNeighbour`
- Class: source-verified

## Assessment

Pass.
