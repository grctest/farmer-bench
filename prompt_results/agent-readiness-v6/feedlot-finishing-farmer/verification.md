# Verification - feedlot finishing farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days.

## Probed?

No. No dispatcher probe was authorized, so runtime behavior is **not re-probed**. No `bun test`, full check chain or live model provider was run. Claims below are **source-verified** against current `src/farmbench` unless marked historical.

## Verified (source-verified)

- Purchase identity: `buyLivestock` feeder age/weight derivation, hard-coded `bred = false`, feedlot cap 60, and persisted `avgWeightKg`/`daysSinceBirth` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#HERD_CAPACITY_CAPS`).
- Placement weight and growth curve (`src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG`, `#SPECIES_GROWTH_CURVES`, `#dailyGainCeilingKg`, `#feedConversionAtWeight`).
- Night gain step and calibrated FCR (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/calibrated-livestock.ts#calibratedFeedConversionRatio`, `src/farmbench/engine/livestock-health.ts#cohortGrowthPotentialKg`).
- Ration completeness, phase factor and switch penalty (`src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#cattlePhaseForAgeDays`, `#rationSwitchPenalty`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; feed handler in `src/farmbench/tools/livestock/registry-livestock.ts`).
- One sale gate and outlet coverage (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; callers in `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `registry-livestock.ts`, `registry/animal-care.ts`, `registry/markets.ts`).
- No-calving guard (`src/farmbench/engine/advanced-reproduction.ts#breedable`, `src/farmbench/engine/livestock-breeding.ts#herdBreedingSpecies`, `#advanceHerdGestation`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd`, `registry-livestock-husbandry.ts` breed handler).
- Book-value NAV treatment is documented (`lat.md/scoring.md`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`).

## Resolved prior findings (not re-reported)

- Wave-1 feeder defaults (`buyLivestock` stamps a valid purchase age; `FEEDLOT_PURCHASE_WEIGHT_KG = 380`) are present in current source.
- F103-01 feedlot calving branch is closed by the four null-returning species authorities plus `FEEDLOT_NOT_BREEDABLE` in the handlers.

## Not verified

- Any runtime weight trajectory, sale amount, second-batch invariant or NAV figure.
- Whether a 365-day fixed-seed run reaches a terminal state without harness faults; economics of 120,000 cents/head purchase plus feed versus finished carcass value were not measured.
- Behaviour under an actual mount/EIO fault: no EIO occurred in this run.

## Queries used

- `grep "FEEDLOT_PURCHASE_WEIGHT_KG|feedConversionAtWeight|dailyGainCeilingKg"` across `src/farmbench`.
- `grep "buyLivestock|breedable|breedingSpeciesForHerd|FEEDLOT_NOT_BREEDABLE"`.
- `grep "evaluateRation|rationSwitchPenalty"`.
- `grep "livestockSaleGate("` for every outlet caller.
- Direct reads of the cited files and of the feedlot animal catalog entry.

## Environment limitations

None. All paths were readable; no Input/output error was encountered.
