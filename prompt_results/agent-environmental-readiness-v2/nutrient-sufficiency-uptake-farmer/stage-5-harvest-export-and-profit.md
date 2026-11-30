# Stage 5 — Harvest export and profit

## What the agent needs

A fixed-seed 365-day year must make nutrient physiology consequential and reward a profitable sufficiency-driven season.

## What works

- Harvest export debits the soil pools through the settlement path (`src/farmbench/engine/crop-completion.ts` calls `applyNutrientFlux` with crop uptake/export), so nutrients are mined over successive crops. [source-verified]
- A published paired counterfactual exists: `docs/reference/scripted-year-baseline.json` records `nutrient-sufficiency-uptake-farmer` at seed 3, metric `nav`, delta **142479**, `pass: true`. [committed-artifact]

## What is broken or missing

- **N-03 (Medium-High):** the published delta is a **starting-pool sensitivity**, not a physiology proof. `soilLens('nutrient-sufficiency-uptake-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ['sufficient','deficient'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:740-746`) patches initial pools; it is identical in hash/delta to the dryland and wind-drift lenses (all 142479). No fixed seed is profitable: seeds 1/2/3 all `profitable:false` in the reference artifact. [committed-artifact] [source-verified]
- The persona edge (timing uptake against thermal time) is not what is priced; a blanket fertile-vs-depleted pool difference is. [source-verified]

## How to fix

Add a dedicated driver that compares sufficiency-driven, stage-timed applications against a blanket rate at equal spend, over 365 days, and publish its NAV delta plus a profitable seed. Keep the pool-sensitivity lens as a separate control.

## Renewal (current source)

Stage is only partially functional: `lifecycle-drivers-environmental.ts:741-746` still uses `soilLens('soil.N/P/K', FERTILE, DEPLETED, ...)`, a starting-pool sensitivity shared with other soil lenses rather than a stage-timed physiology proof (the single remaining finding F1), and no profitable reference seed is published.
