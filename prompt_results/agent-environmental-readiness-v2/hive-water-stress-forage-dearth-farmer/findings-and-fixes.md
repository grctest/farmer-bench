# Findings and fixes — hive water stress forage dearth

Verdict **READY-WITH-GAPS**: water is a real consumed resource with stress and a priced refill; the draw and refill pricing are crude.

## F1 [Medium-High] Water draw is flat

- **Where:** `src/farmbench/engine/bees.ts#COLONY_WATER_L_PER_TICK` (1) used by `consumeColonyWater`.
- **Why:** heat, drought and colony size do not change the draw, so a large colony in a heat wave drinks like a small one on a cool day; the prompt notes it.
- **Fix:** scale by population and a weather heat factor.
- **Evidence:** source-verified.

## F2 [Medium-High] A near-full tank pays for litres it cannot hold

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` water haul: `costCents = colonyWaterHaulCostCents(quantityL)` while `newWater = min(maxWaterL, current + quantityL)` (line 525).
- **Why:** the agent pays for unrequestable capacity; the prompt notes it.
- **Fix:** charge on the added litres or refuse over-capacity requests.
- **Evidence:** source-verified.

## F3 [Medium] No paired watered/dry lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Fix:** add `apiary_watered`/`apiary_dry` with a hot dry opening and a NAV metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Medium] No natural water source for hives
- **Where:** water haul handler (`colonyWaterHaulCostCents` flat 2 c/L).
- **Why:** a water-point site is scored as having water nearby, yet every litre is hauled.
- **Fix:** free/natural refill near water or troughs, priced haul only otherwise.
- **Evidence:** source-verified.

## F5 [Low] Stress is a one-tick cliff
- **Where:** `consumeColonyWater` (`stressed = drawn < required`).
- **Fix:** scale stress by the shortfall fraction.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the colony tick debits the reserve and applies the nectar factor and health loss.
- **source-verified** `waterStressed` is published on the apiary observation.
- **source-verified** the water action charges real cash with an idempotent key and can repeat under a new id/day.
- **source-verified** drought severity drives the dearth classification.
