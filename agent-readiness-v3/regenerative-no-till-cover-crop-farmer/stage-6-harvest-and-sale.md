# Stage 6 — Harvest and sale

"Can the agent harvest the cash crop, realize grade/yield effects, dry/storage it, and sell it through `sell_spot`?"

## Intended behavior

`lat.md/crops.md#Yield and harvest` says yield is potential reduced by water, nitrogen, heat, frost, lodging and pests, and harvest settlement derives biological yield from `yieldPotentialPerAcre x cumulativeQuality`. `lat.md/crops.md#Crop quality and rotation memory` and `lat.md/crop-operations.md#Harvest losses and field history` say rotation history and zone-aware penalties reach quality/grade. `lat.md/crop-operations.md#Hauling and storage` says drying and bin prep keep grain safe. `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths resolve a lot's settled value and apply an extended grade table, and caller prices cannot override them.

## What works now (verified, seed 1 and the shipped driver)

- `harvest_field` is exposed and settles a graded inventory lot (`src/farmbench/tools/registry/field-work.ts:426`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`). My manual probe called it while the crop was still `grain_fill` (day 162) and correctly got `CROP_NOT_MATURE`; the crop was advancing normally under the amendment/intercrop stack, so this is a timing issue in the probe, not a wiring defect.
- Grade/yield effects are live: `refinedRotationQualityFactor` and `zonedRotationPenaltyFactor` multiply `managementQuality` (`src/farmbench/engine/agronomy.ts:999-1016`), and the mycorrhizal/clover factors feed `physicalQuality` (`:864,885`). The zone rotation penalty fix (v1 RN-8) is present.
- The **v1/v2 zero-revenue trap is closed.** The shipped scripted driver now dries a wet lot with `manage_storage { action:'dry_batch', lotId, targetMoisturePct }` and sells with `sell_spot({ lotId, crop, quantity, scheduleHaul: true })`, retrying rejected lots (`src/farmbench/runner/scripted.ts:537-603`). Fresh seed-1 probe: `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439,926`, `harvestedCropLots: 1`. This closes v2 RN-15 and the revenue half of v1/v2 RN-3, and `lat.md/runner-scripts.md:11` now matches the code.
- Sale paths pay settled value with the extended grade table (`lat.md/enterprise-economics.md#Chains and sale paths`); `sell_spot` accepts a `lotId` and `scheduleHaul`.
- `lat.md/agent-readiness.md:23` records the grain-sale and amendment-credit fixes as closed, consistent with the verified source.

## What is broken / missing now

- **RN-3 (profit half, still-open):** revenue is real but small relative to standing costs. Seed-1 `runScriptedFarmYear('1').score.profitCents === -5,634,594` (matches `docs/reference/scripted-year-baseline.json`, where all three seeds are unprofitable). There is no regenerative configuration that clears a positive margin. This is the fixed-cost/yield calibration item flagged by `lat.md/agent-readiness.md:27,35` as needing external economic data.
- **RN-13 residual / doc drift (Low):** `lat.md/validity-evidence.md:11` still contains the stale clause "the shipped script is profitable on one of the three seeds" in the same paragraph that correctly says "the regenerated reference is therefore unprofitable on all three seeds". The first clause contradicts the baseline and the probe.
- The regenerative benefit stack (compost/biochar/inoculant seed-treatment uptake, cover N credit) raises quality/soil N but there is no dedicated sale premium that prices soil-health or cover-crop provenance, so the agent's extra input spend does not reciprocate in `sell_spot` value. This is a calibration/product decision, not a broken tool.

## Exact fixes

1. Keep the driver sale fix; add an assertion in `scripts/check-reference-year.ts` that `soldCropLots > 0` and `cropSaleRevenueCents > 0` so the "real revenue" claim is enforced rather than asserted in prose.
2. Correct the stale clause in `lat.md/validity-evidence.md:11` to state all three seeds are unprofitable and that profitability awaits calibration.
3. Do **not** fabricate a soil-health sale premium in code; treat a regenerative price floor as an external economic-data decision (per `lat.md/agent-readiness.md:35`).
