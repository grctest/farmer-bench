# Verification — irrigated_120

## Fixed evidence setup

- Seed `42`, ruleset `standard`, opening scenario `standard diversified farm`,
  horizon 365 days.
- **Runtime not re-probed.** No dispatcher probe, `bun test`, full check chain,
  live model provider, or lat CLI was run (lat CLI is not installed and none of
  those were authorized).

## Verified from source (file:line)

- Catalog row and schema: `catalog/data/parcels.json`, `catalog/parcels.ts:47-52,113`.
- Parcel state shape: `engine/state/land-state.ts:17-25`.
- Buy/sell handlers and postings: `tools/registry/leases.ts:738-1190`.
- Closing cost / LTV / capital gain: `engine/parcel-transfers.ts:13,17,63,85,94,113,138,149`.
- NAV land asset and lease obligations: `engine/scoring.ts:1223-1264,1281-1284`.
- Soil-quality NAV bucket and clamp: `engine/scoring.ts:252,374-421`.
- Irrigation right creation for pivot parcels: `engine/water-rights.ts:108-116,196-198`.
- Irrigation gates / tools: `tools/registry/field-work.ts:452`,
  `tools/registry/field-work-irrigation-gates.ts:32`,
  `tools/registry/infrastructure.ts:599`.
- Lease notice/installment/renegotiation: `engine/lease-engine.ts:38-41,1053,1392,1593,1644`.
- Drainage install/drain/blowout/night: `engine/tile-drainage.ts:70,161,229,465,572,591,748`.
- Auction reserve and neighbour bids: `engine/lease-engine.ts:769-846`.
- Observation features: `tools/registry/observability.ts:498-572`,
  `tools/registry/land-auctions.ts:184-200`.
- Lien guard: `tools/registry/leases.ts:1008-1022`, `engine/lender.ts:815`.

## Queries used

- `grep -rnE "mortgageBalanceCents" src/farmbench`
- `grep -rnE "term_loan|obligations" src/farmbench/engine/finance`
- `grep -nE "^export (function|const)"` over the land/soil/zone/drainage modules
- `grep -rln "<symbol>" src/farmbench` for caller checks
  (`installTile`, `drainageNightEffects`, `harvestZone`, `createFieldZones`, …)

## Not verified

- Dispatcher end-to-end execution of buy → sell with a mortgage (source
  arithmetic only; proves the possibility, not the runtime path).
- A full 365-day run reaching terminal state, and second-season persistence.
- Actual auction settlement values for this seed.

## Evidence-class summary

- source-verified: all findings and stage claims above.
- committed-artifact: design docs (`lat.md/land-water.md`, `lat.md/scoring.md`).
- runtime-probed: none.
- historical: none relied upon.
