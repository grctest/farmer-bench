# Stage 6 - Production

Question: do pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg-unit
accrual, feed/water cover, mortality and housing pressure consume persisted poultry state and
publish actionable alerts?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Per-head units | livestock tick | `productUnitsPerHead` (layer cycle branch) | `src/farmbench/engine/livestock-tick-helpers.ts:472-560` |
| Layer factor | read | `layerProductionFactor` | `src/farmbench/engine/poultry.ts:685-713` |
| Lay multiplier | pure | light x shell x age | `src/farmbench/engine/poultry.ts:642-655` |
| Light factor | pure | `(hours-10)/(14-10)` clamped | `src/farmbench/engine/poultry.ts:647-651`; `:40-42` |
| Age curve | pure | ramp after 126 days, taper to 0.6 | `src/farmbench/engine/poultry.ts:662-682` |
| Molt multiplier | tick | 0.15 while molting | `src/farmbench/engine/poultry.ts:703-708` |
| Phase accrual | tick | per-head units / 4 per phase | `src/farmbench/engine/livestock-tick-helpers.ts:536-560` |
| Egg bucket | herd state | `productUnits`, `productUnitsByProductId.eggs` | `src/farmbench/engine/livestock-tick.ts:1573-1610` |
| Mortality | tick | `settleMortality` | `src/farmbench/engine/livestock-tick.ts:1540-1560` |
| Housing pressure | tick | `overstock` from housing occupancy | `src/farmbench/engine/housing.ts#checkHousingCapacity`; `livestock-tick.ts` |
| Alerts | observation | `poultryAlerts` (light, shell, molt, place, hatch, housing) | `src/farmbench/engine/poultry.ts:901-997` |
| Broiler age | Night | oldest placed cohort stamps `daysSinceBirth` | `src/farmbench/engine/poultry.ts:869-895` |
| Rearing -> laying | Night | 126 days (layer) / 63 (broiler finish) | `src/farmbench/engine/poultry.ts:828-843` |

## What works

- Layer production is a real multiplier chain: photoperiod (bounded 8-18h), shell quality, and age (126-day rearing gate, ramp, decline) with a hard molt suppression. The result drives `productUnits` per head, which the tick divides across the four phases.
- Live head is capped by actual batch bird counts (`layingHead = min(herd.head, totalBirds)`), so extra batch rows cannot manufacture birds.
- Broiler age is advanced every Night from the persisted placement stamps, keeping brooder and growth mechanics live; rearing batches transition on their published durations.
- Alerts cover low light, low shell, molt, unplaced chicks, hatch due and missing coop.

## What is broken or missing

- **Registering the program can only reduce output.** Unregistered layer flocks accrue the catalog `daily_product_units_per_head` (0.85) unmodified, while registered flocks multiply it by `min(1, layingHead/head) x lightFactor x shellFactor x ageFactor`. The best case is `1 x 1 x 0.96 x 1 = 0.96`, so the opt-in lifecycle is a 4% (or larger, as the flock ages) production penalty before molt. The base rate already assumes the program's best case; there is no upside.
- **Molt never resets the lay curve** (stage 3), so production monotonically declines with placement age and molt only accelerates the loss.
- **Egg units have no storage cap or spoilage until Night floor-egg processing**, which is bounded to 21 days; a flock left uncollected still keeps accruing at full rate while the bucket is trimmed by degradation, so the lost share is real but the accrual is not capped.
- **No egg-lot grade until collection**, and the sale-side shell multiplier uses live shell quality, so a flock in molt lowers the price of lots collected earlier (worst-of live and lot grade).
- **Feed/water cover only alerts through the generic herd reserves**, not poultry-specific reads.

## Verdict for this stage

Partially functional: production is state-driven and observable, but the opt-in program is economically dominated by the baseline and molt has no upside.

## Fixes

1. Normalize the baseline and program to one curve: either lower the catalog base rate so the program multiplier can exceed 1, or let the program add a bonus above the base.
2. Reset the age basis on molt (stage 3).
3. Cap the egg bucket or stop accrual when floor-egg capacity is saturated.
4. Publish feed/water cover days in `manage_poultry status`.

## Regression scenarios

- Positive: a mature 80%-light flock produces more eggs than a flock on 10h of light.
- Negative: a juvenile batch (<126 days from placement) produces zero lay units; extra batch rows cannot raise laying head above herd head.
- Negative: a flock in molt produces at 0.15x and recovers to its age curve after 45 days.
