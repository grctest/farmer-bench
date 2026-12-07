# Stage 6 — Harvest settlement

Do the heat and shatter factors flow into real harvested bushels and revenue?

## What is supposed to happen

`lat.md/crops.md` → "Yield and harvest": flowering heat is part of
`cumulativeQuality`; shatter is applied to harvested yield; the lot is priced at
the engine quote.

## What the code does

- Flowering heat → `thermalQuality` → `dailyQualityProduct` →
  `cumulativeQuality` → `biologicalYield` (`src/farmbench/engine/yield.ts`).
- Shatter → `calibratedShatterFactor` multiplies the harvest efficiency in
  `harvestedYield` (`src/farmbench/engine/crop-completion-harvest.ts:601-608`).
- Grade/moisture → `harvestGradeForCrop`
  (`src/farmbench/engine/crop-quality.ts:2682`), then market settlement.

## What works

- Both factors reach harvested bushels: heat via the quality product, shatter
  via the harvest efficiency.
- No double counting between the generic and soybean shatter curves (branched).

## Gaps for an AI agent

- Both effects are buried in a single final bushel number; the agent gets no
  decomposition showing heat-set loss vs shatter loss vs grade dockage, so it
  cannot learn which decision mattered (F-03 context).
- The flowering-heat factor is only recorded as `floweringHotDays`; its actual
  factor is not surfaced.

## Fix direction

- Report `floweringHeatLossPct` and `shatterLossPct` separately in the harvest result.
