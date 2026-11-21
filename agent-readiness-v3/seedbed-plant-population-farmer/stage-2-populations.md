# Stage 2 — Populations (per-acre seeding rates and seed-cost math)

## Intended behavior

`lat.md/machinery-labor#Inputs and upkeep` says seed orders pay a deposit and check refuge, and input prices/seed stocks bound what an agent can buy. `lat.md/crop-operations#Interventions` ties target population to establishment through the seedbed factor. The catalog module `src/farmbench/catalog/seed-populations.ts` is the intended source of truth: it converts each crop's catalog rate to seeds per acre and defines a per-crop acceptance band (`assertSeedPopulations`).

## What works now (probe-confirmed)

- The conversion is live in the catalog layer: `seedRateSeedsPerAcre` returns `rate.quantity` for `seeds/ac` rates, and converts `lb/ac`/`bu/ac` using per-crop seed counts (`src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `:186-199`). Corn's catalog rate is **33,500 seeds/ac** (probe of `run.catalog.crops`).
- The planting tool accepts `seedUnits` and derives `populationFactor = min(1, seedUnits / (seedRate.quantity × acres))` (`src/farmbench/tools/registry-work-order-planting.ts:251-254`, `:303-304`), and validates positive seed units.
- Seed-cost math is real and posts to the ledger. With no matching inventory lot, `provisionalCropSeedCostCents` charges 10% of gross (`src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents`): corn at 220 bu/ac × base price × 40 ac × 1 × 0.10 = **404,800c** (probe). With a matching inventory lot, actual lot value is consumed instead (`registry-work-order-planting.ts:316-353`, `:749-773`); a probe-bound order posted a real `Crop seed expense` debit.
- Named seed lots feed germination/vigor/purity into `seedQuality` at settlement (`src/farmbench/engine/crop-completion.ts:456-474`), so purchased seed quality is not cosmetic.

## What is broken or missing now

1. **Population bands are validation-only and invisible (NEW, Medium-High).** `SEED_POPULATION_BANDS` (e.g. corn 25,000–45,000 seeds/ac, `seed-populations.ts:98-166`) is consumed only by `seedPopulationForCrop` → `assertSeedPopulations` at catalog load (`:207-260`). No tool or observation exposes the band or the converted seeds-per-acre, so the agent cannot choose a defensible `targetPopulationPerAcre`. Fix: add a read-only `get_seed_population_guide` tool returning `seedPopulationForCrop(crop)` plus the catalog rate and band.
2. **`targetPopulationPerAcre` is an unvalidated free number with a sharp penalty (NEW, High).** `plantingSeedbedFactor` compares `seedUnits/acres` to this caller-supplied "optimal" via `populationYieldFactor` (`src/farmbench/engine/crop-interventions.ts:57-65`). In the probe, a normal seed rate with `targetPopulationPerAcre: 100000` cut settled yield from 102.76 to **67.92 bu/ac (−34%)** with no warning; leaving the argument absent is neutral. Fix: validate the value against `seedPopulationBandFor(crop.id)` at order time and warn/reject when it is outside the band; surface the computed `populationYieldFactor` in the result.
3. **Over-seeding cannot help (NEW, Medium).** `populationFactor` is capped at 1 (`:303-304`), so buying more than the catalog rate never raises yield — only thin stands are punished. This is a deliberate bounded model, but the persona must be told that the edge is "avoid thin stands", not "maximize seed". Document this in `get_crop_guide`.
4. **Seed cost is a provisional 10%-of-gross estimate without a real lot (NEW, Info).** Only bought seed lots give price-derived cost; the fallback flat rate is a placeholder (`PROVISIONAL_SEED_COST_SHARE`, `crop-valuation.ts:8`). Acceptable for an audit, but the agent has no tool explaining the difference between `seedSource: 'inventory'` and `'provisional'`.

## Exact fixes

- Add `get_seed_population_guide` in `src/farmbench/tools/registry/observability.ts` that calls `seedPopulationForCrop` and `seedRateSeedsPerAcre` from `src/farmbench/catalog/seed-populations.ts` and returns `{cropId, catalogRate, plantedSeedsPerAcre, band, accepted}`.
- In `src/farmbench/tools/registry-work-order-planting.ts:284-302`, validate `targetPopulationValue` against `seedPopulationBandFor(crop.id)`; push a `population_target_out_of_band` warning and include the computed ratio in `data`.
- In `src/farmbench/tools/registry/observability.ts#getCropGuide` (`:1002-1108`), add a `populations` bulletin entry summarizing the flat-band/no-over-seed rule and pointing at the new guide tool.
