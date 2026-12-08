# Verification — crp_ready_strip_35

## Fixed evidence setup

- Seed `42`, ruleset `standard`, opening scenario `standard diversified farm`,
  horizon 365 days. **Runtime not re-probed** (no dispatcher probe, tests, check
  chain, model provider, or lat CLI).

## Verified from source

- Catalog row/schema: `catalog/data/parcels.json`, `catalog/parcels.ts:47-52,113`.
- Parcel state: `engine/state/land-state.ts:17-25`.
- Buy/sell + CRP tools: `tools/registry/leases.ts:738-1190,1961-2144`.
- CRP gates/effects: `engine/programs.ts:700-761`; caller `leases.ts:2089`.
- CRP Night rental/breach: `engine/finance/transfers-night.ts:320-424`.
- CRP planting block: `tools/registry-work-order-planting.ts:813`.
- CRP alert: `engine/observe-alerts.ts:909-910`.
- Soil-quality NAV: `engine/scoring.ts:252,374-421`.
- Auction reserve: `engine/lease-engine.ts:721-727,769-846`.
- Drainage: `engine/tile-drainage.ts:70,161,229,465,572,591,748`.
- Lien guard/sale: `tools/registry/leases.ts:1008-1022,1122-1166`.

## Queries used

- `grep -rnE "crpEnrollmentEffects" src/farmbench`
- `grep -rnE "crpAnnualPaymentCents|crp:" src/farmbench/engine src/farmbench/tools`
- `grep -rnE "conservationRestriction" src/farmbench/engine`
- `grep -rnE "mortgageBalanceCents" src/farmbench`

## Not verified

- Dispatcher execution of CRP enrollment → Night payment for a fixed seed.
- 365-day terminal state and second-season persistence.
- Actual CRP payment amount for this seed (rate is catalog-calibrated).

## Evidence classes

source-verified (all findings); committed-artifact (lat.md docs); runtime-probed
none; historical none relied on.

## Enhancement pass

Re-checked every finding against current source (no tests, harness, model provider or lat CLI run; runtime not re-probed).

- CRP-F01 corrected in reachability: `buy_land` stores only `parcel.mortgageBalanceCents` while crediting `term_loan` (`leases.ts:860-905`), so `assertStateInvariants` (`engine/state/invariants.ts:1158-1166`) fails and the dispatcher returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION` (`runner/dispatcher.ts:1518-1534`). The sale still removes the parcel without retiring debt (`leases.ts:1122-1166`). Kept High; `HP-01` grades the same root cause Critical.
- CRP-F02 confirmed: no writer decrements `mortgageBalanceCents`; `obligations-night.ts:138-150` sees only `finance.termLoans`.
- CRP-F03 confirmed: `crpEnrollmentEffects` is called at `leases.ts:2089` and CRP cash settles in `transfers-night.ts:404-427`.
- CRP-F04 confirmed: `scoring.ts:252` private, used at `:420,:865`.
- CRP-F05 confirmed: `lease-engine.ts:717-727` private; C multiplier 0.82.
- CRP-F06 confirmed: `home_place_40` is the single starting lease (`parcels.json:8-17`, `scenario.ts:547-577`).
- NEW-01: `sell_land` leaves `crp:<parcelId>` and any CRP lease restriction behind; Night skips a missing parcel but pays again if the id is re-bought, and `enroll_crp` blocks re-enrollment (`transfers-night.ts:325-335`, `leases.ts:2029-2037`).
- Could not verify: dispatcher execution of CRP enrollment -> Night payment, terminal state, second-season persistence, or the actual capped rental for this seed.

Queries / reads used in this pass: reads of `tools/registry/leases.ts:738-1190,1961-2144`, `engine/scoring.ts:240-269,590-769,1215-1264,1268-1297`, `engine/lease-engine.ts:700-859`, `engine/state/invariants.ts:1135-1167`, `engine/finance/transfers-night.ts:300-439`, `engine/finance/obligations-night.ts:120-169`, `engine/scenario.ts:535-579`; greps of `mortgageBalanceCents`, `crpEnrollmentEffects`, `SOIL_QUALITY_CENTS_PER_ACRE`, `lienSaleGuard`, `expireRentRenegotiations` and `crp_ready_strip_35|home_place_40|starting_lease` in `parcels.json`.

Evidence-class summary for the enhancement pass: source-verified for every disposition; committed-artifact none; runtime-probed none; historical only the prompt's `crpEnrollmentEffects` premise (now stale).
