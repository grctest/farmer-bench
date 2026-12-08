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

## Enhancement pass

Re-checked every finding against current source (no tests, harness, model provider or lat CLI run; runtime not re-probed).

- DAD-F01 corrected in reachability: `buy_land` credits `term_loan` but stores only `parcel.mortgageBalanceCents` (`leases.ts:860-905`), so `assertStateInvariants` (`invariants.ts:1158-1166`) fails and the dispatcher rejects with `VALIDATION_ERROR`/`INVARIANT_VIOLATION` (`runner/dispatcher.ts:1518-1534`); the sale still drops the parcel without retiring debt (`leases.ts:1122-1166`). Kept High; `HP-01` is Critical for the same root cause.
- DAD-F02 confirmed: `obligations-night.ts:138-150` sees only `finance.termLoans`; no writer decrements the mortgage.
- DAD-F03 confirmed: `scoring.ts:252` private, used at `:420,:865`.
- DAD-F04 confirmed: `lease-engine.ts:717-727` private; B+ multiplier 1.01.
- DAD-F05 confirmed: `home_place_40` is the single starting lease (`parcels.json:8-17`, `scenario.ts:547-577`).
- Also corrected: the README down-payment figure (37,920,000¢) ignored 2% closing costs; `parcelMinimumDownPaymentCents` charges 20% of the 193,392,000¢ total = 38,678,400¢, matching stage-04.
- Could not verify: dispatcher execution of a financed buy -> sale for this seed, whether opening cash meets the down payment, terminal state or second-season persistence.

Queries / reads used in this pass: reads of `tools/registry/leases.ts:738-1190`, `engine/parcel-transfers.ts:1-310`, `engine/scoring.ts:590-769,1215-1264,1268-1297`, `engine/lease-engine.ts:700-859`, `engine/water-rights.ts` (`parcelSupportsIrrigation`), `catalog/data/parcels.json`; greps of `mortgageBalanceCents`, `SOIL_QUALITY_CENTS_PER_ACRE`, `expireRentRenegotiations`, `renegotiateLeaseRent`, `parcelSupportsIrrigation`.

Evidence-class summary for the enhancement pass: source-verified for every disposition; committed-artifact none; runtime-probed none; historical none relied on.
