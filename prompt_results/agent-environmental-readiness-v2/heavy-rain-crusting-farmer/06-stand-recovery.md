# Stage 6 - Stand recovery and yield effect

Final population feeding yield factors; is the crust penalty real, reconciled,
and settled at harvest?

## What works

- Harvest settlement reads the stand's fixed `populationFactor` and
  `cumulativeQuality` through `yieldPotential`/`harvestedYield`
  (`src/farmbench/engine/yield.ts:12-23`; `lat.md/crops.md#Yield and harvest`).
  `source-verified`.
- A successful replant installs a fresh stand with a new population factor and
  a new planting window (`src/farmbench/engine/crop-completion.ts:1100-1135`),
  so a recovered stand is settled as a new crop, not a patched old one.
  `source-verified`.
- Harvest summaries retain the stand's `emergedPlantsPerAcre` for the audit
  trail (`src/farmbench/engine/crop-completion-harvest.ts:1444-1447`).
  `source-verified`.

## Gaps

- **No reconciliation between emerged stand and settled population.** The
  harvest population factor never sees `emergedPlantsPerAcre` or
  `crustLossPct`; the two are published side by side but never reconciled.
  `source-verified`.
- The crust loss reaches yield only as one daily physical-quality record
  (`agronomy.ts:1801-1804` -> `phenology.ts:700-736`), and the seasonal index
  averages categories over days (`phenology.ts:943-974`). A 20-35% one-day
  physical hit is therefore a sub-percent yield effect at typical
  sensitivities; the exact number for a fixed seed is `not re-probed`.
- A stand that is thinned but not replanted is never marked failed by crust,
  so the kill-gate path cannot zero it; it simply settles at the planted
  population (`src/farmbench/engine/agronomy.ts:1810-1889`). `source-verified`.

## Agent consequence

The crust penalty is not reconciled into the harvested stand. The only
consequential recovery is a replant that replaces the stand; otherwise the
loss is effectively cosmetic. That makes the agent's optimal play "replant or
ignore", not "measure and manage".
