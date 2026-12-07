# Stage 2 - Authority

Question: do `RMA_CROP_PROFILES`, `rmaProducerPremiumCentsPerAcre` and
`rmaHarvestPriceCentsPerBu` derive price and premium from the catalog, with a caller-supplied
price or APH rejected?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Profile table | engine constant | corn/soybean/sunflower/canola etc. | `src/farmbench/engine/calibrated-finance.ts:134` | source-verified |
| Premium/acre | enrollment | `RMA_CROP_PROFILES[crop].producerPremiumCentsPerAcre[coverage]` | `src/farmbench/engine/calibrated-finance.ts:228` | source-verified |
| Harvest price | policy creation | `rmaHarvestPriceCentsPerBu(crop)` | `src/farmbench/engine/calibrated-finance.ts:251` | source-verified |
| Reject caller price/APH | `enroll_insurance` | ignored + echoed | `src/farmbench/tools/registry/insurance.ts:273` | source-verified |
| Indemnity price | `indemnityCentsFromPolicy` | `policy.harvestPriceCentsPerBu ?? catalog ?? projected` | `src/farmbench/engine/insurance-engine.ts:281` | source-verified |

## What works

- The catalog is the single authority for price, APH and per-acre premium. No caller value can
  enter the policy, so a forged price or APH cannot inflate the guarantee at purchase.
- Unsupported crops and coverage levels are rejected with explicit codes.

## What is broken or missing

- The harvest price is a **static catalog constant**, not the run's realized market close, so the
  indemnity never responds to what the crop was actually worth.
- There is no projected-price floor: if the harvest price falls below the projected price, the
  guarantee falls with it, unlike standard revenue protection which uses
  `max(projected, harvest)`.
- `insurancePremium` (the published gross/subsidy split) is not the enrollment path.

## Fixes

- At settlement, price with the recorded market close for the crop and use
  `max(projectedPriceCents, harvestPriceCents)` for the guarantee.
- Route premium display through one authority (`insurancePremium` or the RMA per-acre table).
