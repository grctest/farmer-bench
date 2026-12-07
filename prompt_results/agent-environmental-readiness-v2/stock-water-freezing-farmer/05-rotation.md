# Stage 5 — Rotation

`checkRotation`, `paddockWaterShare`, and whether frozen paddocks actually get rested.

## What works

- `checkRotation` ([[src/farmbench/engine/grazing.ts#checkRotation]]) refuses a move on a down fence, on frozen unheated water (`WATER_FROZEN` at frozen >= 0.5), and inside the 21-day rest window (`PASTURE_REST_REQUIRED`). Refusal is reachable through `rotate_pasture`, `check_rotation` and `graze_paddock` ([[src/farmbench/tools/registry/housing.ts#housingToolEntries]]).
- When a rotation is refused the paddock is not grazed, so it is effectively rested and its `restDays` keeps climbing in `advancePaddocksNight`.
- `paddockWaterShare` publishes the drinkable share in the success payload, and `grazePaddock` consumes it.

## What is broken or missing

- The rotation gate cannot see a forecast freeze. `paddockTMinC` ([[src/farmbench/tools/registry/housing.ts]]) ignores a caller `tMinC` (echoed as `ignoredArgs`) and falls back to a literal `10` when the weather read is undefined. An agent planning a move for a cold night gets a false "can rotate", and a failed weather read silently disables the `WATER_FROZEN` gate entirely.
- `checkRotation` refuses at frozen >= 0.5 while `paddockWaterShare` discounts by `1 - frozen * 0.9`; the two thresholds are inconsistent and neither is documented in [[land-water#Water operations]].
- `grazePaddock` scales forage demand by the water share ([[src/farmbench/engine/grazing.ts#grazePaddock]]) rather than modelling thirst: a frozen trough just makes the herd eat less, with no thirst tier or mortality in this path. The welfare cost is invisible here.

## How to fix

Give `paddockTMinC` a forecast day and a bounded caller override instead of a 10 default; share one freeze threshold constant between `checkRotation` and `paddockWaterShare`; surface the resulting thirst tier from `grazePaddock`. See findings F-H4, F-L1 and F-L2.
