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
