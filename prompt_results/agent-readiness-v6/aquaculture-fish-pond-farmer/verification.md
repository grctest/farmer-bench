# Verification

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed**. No dispatcher probe authorized; `bun test`, the check chain, a model provider and the lat CLI were not run.

## Verified (source-verified)

- Pond tool entries exist once each: `crop-animal-expansion.ts:476,517,553,586,662,703,742,814`.
- `buildFishPond` owned-field and full-acre checks: `animal-enterprises.ts:1131-1167`.
- `stockFishPond` season/cap/cash checks: `animal-enterprises.ts:1222-1261`.
- `advanceAquacultureNight` is the only mutator, called from `systems.ts:120-130`; the registry `advance_aquaculture_night` is read-only preview (`crop-animal-expansion.ts:811-843`).
- Growth 120 days, season 60-330: `animal-enterprises.ts:55`, `lifecycle-chains.ts:318-322`.
- Harvest requires an active `harvest` work order bound to the pond field: `animal-enterprises.ts:1326-1341`.
- `sellFish` FIFO, lot-value pricing, dead-lot guard: `animal-enterprises.ts:1574-1656`.
- Active domain from pond presence: `active-domains.ts:31-33`.

## Not verified

- A full 365-day pond cycle through the dispatcher (runtime).
- Provisional-price profitability (runtime).
- Exact schema text in the generated `input-schema-fallbacks.json` (minified data file; not re-read).

## Queries used

- `grep "build_fish_pond|stock_fish_pond|manage_fish_pond|harvest_fish_pond|sell_fish|get_fish_pond_status|advance_aquaculture_night" src/farmbench`
- `grep "advanceAquacultureNight|createFishHarvestWorkOrder|harvestFishPond|sellFish|buildFishPond|stockFishPond|careForFishPond|fishPondStatus|FISH_CENTS_PER_LB|fishGrade" src/farmbench`
- `grep "FISH_GROWTH_DAYS|POND_SEASON_START_DAY|... " src/farmbench/engine/animal-enterprises.ts`

## Evidence summary

Technical support: pond cycle source-complete; sale path partially functional. Economic result: not established.
