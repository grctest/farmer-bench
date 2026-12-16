# Verification - fish pond

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`,
where drought/weather seams matter more); observability `full`; detail `herd`; perturbation
`baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 (730 carry-over). No runtime
probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#AquacultureState`,
  `#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#aerateFishPond`, `#treatFishPond`,
  `#repairFishPond`, `#advanceAquacultureNight`, `#pondOxygenPct`, `#pondDiseasePressure`,
  `#fishGrade`, `#fishPondStatus`, `#harvestFishPond`, `#fishLotConsumptionBlock`, `#sellFish`,
  `POND_CAPITAL_CENTS_PER_ACRE`, `MAX_FISH_PONDS`, `MAX_FINGERLINGS_PER_ACRE`,
  `FISH_DAILY_MORTALITY_RATE`, `POND_OXYGEN_ALERT_PCT`, `POND_DISEASE_ALERT_PCT`,
  `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH`, `FISH_GRADE_MULTIPLIER`.
- `src/farmbench/tools/registry/crop-animal-expansion.ts` fish pond tool entries (`sell_fish`
  lien guard).
- `src/farmbench/engine/lender.ts#fishLienSaleGuard`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- `src/farmbench/catalog/schemas.ts#ANIMAL_IDS`, `#ClosedAnimalIdSchema` (fish is not an animal id).

## Replay / year-boundary assertions

- Pond condition, residue, stocking year, growth days, water stamps and debt persist across
  day 365; a carry-over pond may finish grow-out before the new season start.
- Harvest clears grow-out seams but retains residue and structure condition; a new cycle cannot
  inherit the old harvest's grade.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
