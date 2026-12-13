# Stage 2 - Authority

Question: do `RMA_CROP_PROFILES`, `rmaProducerPremiumCentsPerAcre` and
`rmaHarvestPriceCentsPerBu` derive price and premium from the catalog, with a caller-supplied
price or APH rejected?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Profile table | engine constant | `corn`, `corn_early`, `soybean`, `sunflower`, `canola` | `src/farmbench/engine/calibrated-finance.ts:134-210` | source-verified |
| Premium/acre | enrollment | `RMA_CROP_PROFILES[crop].producerPremiumCentsPerAcre[coverage]` | `src/farmbench/engine/calibrated-finance.ts:228-238` | source-verified |
| Premium charge | enrollment → policy | `rmaInsurancePremiumCents(crop, coverage, acres)` | `src/farmbench/engine/insurance-engine.ts:352-361`; `src/farmbench/tools/registry/insurance.ts:390-394` | source-verified |
| Harvest price | policy creation | `rmaHarvestPriceCentsPerBu(crop)` | `src/farmbench/engine/insurance-engine.ts:345`; `src/farmbench/engine/calibrated-finance.ts:251-253` | source-verified |
| Projected price | policy creation | `profile.projectedPriceCentsPerBu` | `src/farmbench/tools/registry/insurance.ts:387` | source-verified |
| Reject caller price/APH/rate/subsidy | `enroll_insurance` | `ignoredArgs` echo | `src/farmbench/tools/registry/insurance.ts:344-349`, `:411` | source-verified |
| Subsidy | enrollment | `INSURANCE_RATES.find(coverage).subsidy` | `src/farmbench/tools/registry/insurance.ts:320-323` | source-verified |
| Indemnity price | `indemnityCentsFromPolicy` | `policy.harvestPriceCentsPerBu ?? catalog ?? projected` | `src/farmbench/engine/insurance-engine.ts:400-404` | source-verified |
| Market close | not consulted | `marketPrice(state.market, crop)` exists but no insurance caller | `src/farmbench/engine/markets.ts:651-653` | source-verified |

## What works

- The catalog is the single authority at purchase: `aph`, `projectedPriceCents`,
  `premiumRate` and `subsidyPct` in the request are all ignored and echoed back in
  `ignoredArgs`, and the policy is built from the profile row
  (`src/farmbench/tools/registry/insurance.ts:344-397`).
- Coverage is restricted to the four RMA levels (65/75/80/85) and unsupported crops are
  refused with the allowed list (`:299-317`).
- The producer premium comes from the calibrated table, and the harvest price is pinned
  onto the policy at creation so a later catalog edit cannot reprice an old policy
  (`src/farmbench/engine/insurance-engine.ts:343-346`).

## What is broken or missing

- **The harvest price is a static catalog constant, not the run's price.** Settlement
  multiplies the shortfall by `policy.harvestPriceCentsPerBu` (475 for corn, 1263 for
  soybean), never by the day-365 market close from
  `src/farmbench/engine/markets.ts#marketPrice`. A revenue-protection policy is therefore
  not protecting realized revenue.
- **No projected-price floor.** Standard revenue protection uses
  `max(projected, harvest)` for the guarantee price. Here the projected price (462 corn)
  is used only for the premium and the prevented-planting guarantee
  (`src/farmbench/engine/insurance-engine.ts:364-370`); the indemnity ignores it. When
  the harvest price falls below the projected price the payout shrinks exactly when
  revenue is worst.
- **Two premium authorities.** The RMA table is documented as the *producer* (farmer-paid)
  premium (`src/farmbench/engine/calibrated-finance.ts:227`;
  `src/farmbench/engine/insurance-engine.ts:351`), yet Night billing applies the subsidy
  a second time: `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`
  (`src/farmbench/engine/finance/insurance-night.ts:75-78`), as does the obligation view
  (`src/farmbench/engine/finance/obligations-night.ts:156-165`). The separate
  `insurancePremium` calculator (`src/farmbench/engine/insurance.ts:22-41`) prices a
  completely different gross premium from `INSURANCE_RATES` and has no engine caller.
  The billed farmer share is 52% of the published producer premium, and the enrollment
  readout does not equal the day-227 bill.

## Verdict for this stage

Partially functional: caller-forged values cannot enter, but the indemnity price authority
is a fixed constant rather than the market, and the premium basis disagrees with itself.

## Fixes

1. At settlement, price the shortfall with the day-365 market close for the crop and use
   `guaranteePrice = max(policy.projectedPriceCents, harvestClose)`; keep both caller
   arguments rejected.
2. Pick one premium authority: if the RMA table is the producer share, bill
   `policy.premiumCents` directly and keep `subsidyPct` for disclosure; if it is gross,
   rename it (`grossPremiumCentsPerAcre`) and derive the producer share once. Delete or
   wire `insurancePremium`.
3. Add an invariant that the enrollment-reported premium equals the amount
   `upcomingObligationItems` schedules for the same policy.

## Regression scenarios

- Positive: plant a crop, set the market close below the projected price, harvest a
  shortfall → indemnity uses the projected price (`max` floor), not the lower close.
- Negative: a request with `aph: 9999`, `projectedPriceCents: 1`, `premiumRate: 0` or
  `subsidyPct: 1` yields the same policy as a bare request, with all four echoed in
  `ignoredArgs`.
- Negative: the day-227 farmer-paid bill equals `enroll_insurance`'s reported
  `premiumCents` for every coverage level (single premium basis).
