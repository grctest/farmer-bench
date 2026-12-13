# Stage 3 - Wet-spring denitrification and leaching

Do saturated conditions actually remove nitrate from the pool?

## What works

- `dailyDenitrificationLossKgHa` goes to zero below the WFPS onset (0.5) and
  rises with the squared anaerobic factor to the full band (0.75), scaled by
  temperature and a 0.04/day base on the nitrate pool
  (`src/farmbench/engine/soil.ts:890-939`, bands at `453-454`).
  `source-verified`.
- Leaching is `leachable = max(0, nitrate - denitrification)` times
  `min(0.15, drainage / basis)`, basis 50 mm scaled by the tick's hours
  (`soil.ts:492-515`, `605-610`). `source-verified`.
- Both losses are debited from the nitrate pool through `applyNutrientFlux`
  and recorded in the N process ledger (`soil.ts:611-626`).
  `source-verified`.
- `wetSpringRetention` prices fall-applied N at 25% loss versus 8% otherwise,
  scaled by precipitation up to 300 mm with a 10-point inhibitor credit
  (`src/farmbench/engine/nutrient-timing.ts:35-53`), and
  `nitrogenRetentionForApplication` multiplies it with split and incorporation
  efficacy (`src/farmbench/engine/fertilizer.ts:31-47`).

## Gaps

- **Denitrification also runs four times per day** for the same reason as
  mineralization: daily rate, quarter-day call, no hours scaling
  (`agronomy-field-weather.ts:321-328`). `source-verified`.
- **Wet-spring retention is caller-asserted.** At order creation the only
  spring precipitation input is `input['springPrecipMm']`, defaulted to 0
  (`src/farmbench/tools/registry-work-orders.ts:1642-1644`;
  `src/farmbench/tools/work-order-planning.ts:400-423`). The state-derived
  helper `wetSpringRetentionFromHistory` exists (`nutrient-timing.ts:91-100`)
  but has no production caller. An agent can omit the argument and keep
  roughly 0.96 retention even after a wet spring. `source-verified`.
- **The wet-spring warning is dropped.** `fallNitrogenAssessment` returns
  `wet_spring_loss:...` when retention < 0.9
  (`src/farmbench/engine/nutrient-recommendations.ts:380-384`), but
  `createFertilizerWorkOrder` builds its `warnings` array from spreader,
  spill, staging and corn warnings only
  (`src/farmbench/tools/registry-work-orders.ts:1680-1685`).
  `source-verified`.
- The prompt's remaining caveat that retention is "stored but not passed as
  the fourth argument at fertiliser completion" does not reproduce in current
  source: `applyFertilizerWorkOrder` passes
  `persistedRetentionFactor: effectData.nitrogenRetentionFactor` into
  `fertilizerNutrientApplication`'s fourth argument
  (`src/farmbench/engine/crop-operations.ts:521-527`, `567-581`). Marked
  `historical` and superseded by this read.

## Agent consequence

Saturation does remove nitrate - too fast - and the wet-spring haircut depends
on what the agent chooses to declare, with no warning when it bites.
