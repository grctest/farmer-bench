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

## Enhancement pass

Re-verified against current source under the same fixed setup; runtime not
re-probed.

- **Re-verified (source-verified):** IRR-F01 - `leases.ts:875-883` posts the
  `term_loan` credit, `:904` stores only `mortgageBalanceCents`, `:1122-1167`
  sells without a payoff; `scoring.ts:618-622,1281-1284` reads
  `finance.termLoans` for debt and the parcel mortgage for obligations.
  IRR-F02 - `finance/obligations-night.ts:138-150` iterates
  `finance.termLoans`, which `buy_land` never creates. IRR-F03 -
  `scoring.ts:252` is still an unexported `const`.
- **Corrected:** IRR-F04 - `lease-engine.ts:769-783` accepts an optional
  `capRate` argument on the exported reserve function, so the "no caller can
  pass a custom capRate" regression is wrong; the clamp is only a range check.
  IRR-F05 - the prompt note "parcel acquisition basis is purchase-only in the
  catalog" describes `parcelCostBasisCents` (`parcel-transfers.ts:113-136`),
  not tenure; the catalog's single starting lease is not contradicted by it.
- **New:** NEW-01 - `land-auctions.ts:93-115,298-309` prices the
  `irrigated_120` rent lot from `purchasePrice × 0.032 × 1.12 × cycle`
  (~24,371¢/ac) while `auctions.json` publishes 28,000¢/ac.
- **Not re-verified:** dispatcher execution, 365-day profitability, live
  auction outcomes.

Queries used in this pass: `grep mortgageBalanceCents`, `grep term_loan`,
`grep capRate`, `grep leaseAuctionReserveCentsPerAcre`,
`grep SOIL_QUALITY_CENTS_PER_ACRE`, `grep starting_lease`; direct reads of
`leases.ts`, `parcel-transfers.ts`, `scoring.ts`, `lease-engine.ts`,
`land-auctions.ts`, `obligations-night.ts`, `parcels.json` and `auctions.json`.

Evidence-class summary: source-verified for all dispositions;
committed-artifact for catalog rows and auction bands; runtime-probed none.
