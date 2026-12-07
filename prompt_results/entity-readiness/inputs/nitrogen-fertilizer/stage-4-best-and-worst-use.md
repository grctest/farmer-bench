# Stage 4: Best and worst use

Entity `fertilizer-n`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Rate cap | `FERTILIZER_MAX_RATE_LB_PER_ACRE['fertilizer-n']` = 250 for every crop ([[../../../src/farmbench/engine/nutrient-timing.ts]]:418-430); the order is refused with `RATE_ABOVE_MAX` ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1304-1320). | source-verified |
| Timing window | Top-dress past stage cutoff is refused (registry-work-orders.ts:1349-1368, 1567-1592; nutrient-timing.ts:269-293). | source-verified |
| Fall gate | Fall anhydrous is refused before day 274 or warm soil (registry-work-orders.ts:1631-1652; nutrient-timing.ts `fallAnhydrousAllowed`). | source-verified |
| Split reward | One pass = 0.67, same-stage pair = 0.75, two distinct stages = 1.0 (nutrient-timing.ts:244-267), counted against completed same-year N orders (registry-work-orders.ts:486-507). | source-verified |
| Loss path | Nitrate leaching is proportional to drainage above the denitrification term ([[../../../src/farmbench/engine/soil.ts]]:492-515), called in the daily flux (soil.ts:605). | source-verified |
| Acidification | Repeated N lowers pH toward the sufficiency limb (crop-operations.ts:533-545). | source-verified |
| Excess-N penalty | `nitrogenFruitSetFactor` penalises excess N only for pumpkin/dry-bean and corn at VT under shortage ([[../../../src/farmbench/engine/crop-nutrients.ts]]:92-110). | source-verified |

## Trace

- Good use: correct rate under the credited MRTN, split across stages, incorporated → retention ≈ 1 and demand met through the beta curve.
- Bad use: over-rate is blocked at 250; warm-soil fall is blocked; single pass takes 0.67; unincorporated urea takes 0.8; excess nitrate leaches with drainage.
- Observable: `get_field_status` publishes leaching/runoff readouts ([[../../../src/farmbench/engine/observe-views.ts]]:2197, 2275); order results warn `corn_underfed:…` (registry-work-orders.ts:1494-1498).

## Findings

- **N-6 (Medium):** for corn there is no direct burn/waste penalty from over-application beyond acidification and leaching; the rate cap blocks the extreme, but a near-cap application is not demoted by a burn term. The documented "burn" outcome is only represented for the crops in `nitrogenFruitSetFactor`.

## Stage verdict

**Partial.** Good and bad timing/retention demonstrably change retained N and the soil pool, but the over-application penalty is indirect (leaching/pH) rather than a modeled burn for the main crop.
