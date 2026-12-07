# Stage 1 - Orientation

Question: does status expose the coverage ladder, producer premium, projected price, APH
basis and claim deadline before purchase?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Coverage ladder | `enroll_insurance` validation | 65/75/80/85 | `src/farmbench/tools/registry/insurance.ts:246` | source-verified |
| Producer premium | enrollment result `premiumCents` | `rmaProducerPremiumCentsPerAcre x acres` | `src/farmbench/engine/insurance-engine.ts:233`; `src/farmbench/engine/calibrated-finance.ts:228` | source-verified |
| Projected price | policy `projectedPriceCents` | `RMA_CROP_PROFILES[crop].projectedPriceCentsPerBu` | `src/farmbench/tools/registry/insurance.ts:305` | source-verified |
| Harvest price | policy `harvestPriceCentsPerBu` | catalog constant | `src/farmbench/engine/insurance-engine.ts:226` | source-verified |
| APH basis | policy `aph` | catalog constant | `src/farmbench/tools/registry/insurance.ts:304` | source-verified |
| Claim deadline | `report_crop_loss` result `dec10CutoffDay`, `adjusterHoldUntilDay` | `RMA_DEADLINES` | `src/farmbench/tools/registry/insurance.ts:578`; `src/farmbench/engine/calibrated-finance.ts:216` | source-verified |
| Status read | `get_insurance_status` | policies, totals, claim counts | `lat.md/information-programs.md#Insurance` | source-verified (doc) |

## What works

- Prices, APH and premium all come from the `RMA_CROP_PROFILES` catalog row for the crop, and a
  caller-supplied `projectedPriceCents`, `aph`, `premiumRate` or `subsidyPct` is ignored and echoed
  (`registry/insurance.ts:273-278`).
- Enrollment is refused after the sales-closing day and the deadline is echoed.
- The claim workflow publishes the Dec 10 cutoff and the adjuster hold.

## What is broken or missing

- APH basis has no history component (single catalog number).
- The "projected price" is only a preview: settlement uses the harvest price, and there is no
  projected-price floor.
- The coverage ladder is narrower than `INSURANCE_RATES` (50-85), and the subsidy is hard-coded.

## Fixes

- Expose the APH history and the projected/harvest price pair used at settlement in the status read.
- Show the revenue guarantee (`APH x coverage x price`) beside the premium so the agent can compare.
