# Stage 2: Populations — seedbed-plant-population-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_seed_population_guide` (`*`), then `plant_field` (`*`) with `seed_units`/`seedUnits` and optional `targetPopulationPerAcre`/`targetPopulation`; catalog seed-rate units, population-factor capping, out-of-band warnings, seed inventory availability and seed-cost math.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_seed_population_guide` in `w3ReadToolEntries` (`observe`, `*`, read-only); `plant_field` in `fieldWorkToolEntries` (`*`) | source-verified |
| Provider schema / fallback / aliases | `plant_field` required alternatives include `seed_units`/`seedUnits`; `targetPopulationPerAcre`/`targetPopulation`/`target_population` present | source-verified |
| Dispatcher validation | Closed required-alternative `anyOf`; non-positive target population returns `VALIDATION_ERROR` in the handler | source-verified |
| Handler | `get_seed_population_guide` publishes `band`, `plantedSeedsPerAcre`, `finalStandSeedsPerAcre`, `accepted`; `createPlantingWorkOrder` computes `populationFactor = min(1, seedUnits/targetUnits)` and an out-of-band warning | source-verified |
| Engine mutation | `yieldPotential` receives `effectData.populationFactor`; `plantingSeedbedFactor` applies `populationYieldFactor` when a target is supplied; seed is debited only for a bound order | source-verified |
| Scheduler / Night caller | `runScheduler`/Night completion create the stand | source-verified |
| Persisted state / invariants | Stand stores population inputs; inventory lots debited once; `assertStateInvariants` checks integer/quantity bounds | source-verified |
| Observation / alert | Out-of-band population surfaces as a `population_out_of_band` warning in the plant result | source-verified |
| Ledger / NAV / scoring | Seed cost posts via inventory or provisional cash path; stand value via `growingCropValueCents` | source-verified |

## Positive path

A within-band population with a matching target is accepted, priced from inventory when available, and writes a population factor that scales yield potential.

## Negative / guard path

`seedUnits <= 0` or missing rate returns `VALIDATION_ERROR`; out-of-band populations warn rather than block (free will); over-seeding is capped at a factor of 1 and cannot buy extra establishment. No fixed-seed proof of the margin is available.

## Exact source citations

- src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries#get_seed_population_guide
- src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre#seedPopulationBandFor#seedPopulationForCrop
- src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder
- src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor
- src/farmbench/engine/timing-curves.ts#populationYieldFactor
- src/farmbench/engine/yield.ts#yieldPotential

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- No new finding; population capping and warnings are wired as documented.
