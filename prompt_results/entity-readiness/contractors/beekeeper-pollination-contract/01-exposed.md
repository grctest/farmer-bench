# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Apiary neighbour exists | `neighbour-apiary` 'Willow Creek Apiary', kind beekeeper, sensitive_crop true (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Beekeeper counterparty | `COUNTERPARTY.beekeeper = 'beekeeper'` (`src/farmbench/engine/reputation.ts:33`) | source-verified |
| Booking surface is manage_bees, not a hire tool | offers/accept/inspect actions in `src/farmbench/tools/livestock/registry-apiary-contracts.ts`; `pollinationOffers` is a private helper (`:59`, called `:236`, `:351`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: `neighbour-apiary` 'Willow Creek Apiary', kind beekeeper, sensitive_crop true 
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.
