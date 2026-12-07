# Verification — dads_place_240

## Fixed evidence setup

- Seed `42`, ruleset `standard`, opening scenario `standard diversified farm`,
  horizon 365 days. **Runtime not re-probed** (no dispatcher probe, tests, check
  chain, model provider, or lat CLI).

## Verified from source

- Catalog: `catalog/data/parcels.json`.
- Parcel state: `engine/state/land-state.ts:17-25`.
- Buy/sell + lease tools: `tools/registry/leases.ts:738-1190`.
- LTV / capital gain / closing: `engine/parcel-transfers.ts:13,17,63,85,94,113,138,149`.
- NAV land/obligations: `engine/scoring.ts:1223-1264,1281-1284`.
- Irrigation-feature gate: `engine/water-rights.ts:108-116,196`.
- Soil-quality NAV bucket: `engine/scoring.ts:252,374-421`.
- Auction reserve: `engine/lease-engine.ts:721-727,769-846`.
- Drainage: `engine/tile-drainage.ts:70,161,229,465,572,591,748`.
- Lien guard/sale: `tools/registry/leases.ts:1008-1022,1122-1166`.

## Queries used

- `grep -rnE "mortgageBalanceCents" src/farmbench`
- `grep -rnE "parcelSupportsIrrigation|irrigation_pivot" src/farmbench/engine/water-rights.ts`
- `grep -nE "^export (function|const)"` over land/soil/zone/drainage modules

## Not verified

- Dispatcher execution of a financed buy→sell for this seed.
- Whether opening cash can meet the 80% LTV down payment on this seed.
- 365-day terminal state and second-season persistence.

## Evidence classes

source-verified (all findings); committed-artifact (lat.md docs); runtime-probed
none; historical none relied on.
