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

## Enhancement pass

Re-verified against current source (all source-verified):

- `sell_fish` registry and ignored caller lot id: `tools/registry/crop-animal-expansion.ts:668-697` (comment `:670-673`).
- `sellFish` FIFO loop, lot-value proration and dead-lot guard: `engine/animal-enterprises.ts:1574-1671` (`:1606-1647`, `:1615-1618`, `:1586-1599`).
- `fishLotConsumptionBlock` C-grade refusal: `:1566-1570`; `manage_fish_pond` cannot act on a harvested pond: `:1477-1479`.
- Harvest destructure leaves `stockedYearIndex`/`stockedDay`: `:1406-1429`; carry-over season gate: `:453-463`; stocking gate: `:1232-1241`.
- Fingerling cap rejection: `:1246-1252`.
- Night pond alert text names `aerate_fish_pond`/`treat_fish_pond`: `:1060,1066`; registered action is `manage_fish_pond` (`crop-animal-expansion.ts:742-747`).
- Season window days 60-330: `engine/lifecycle-chains.ts:318-322`.
- Single Night advance caller: `engine/systems.ts:120-130, 199`.
- `fishLienSaleGuard` checks every fish lot and takes no lot id: `engine/lender.ts:834-844`.

Could not re-verify: a full 365-day pond cycle, profitability and provider schema parity - no dispatcher probe authorized. Runtime not re-probed (seed 42, current ruleset, standard diversified farm, 365 days).

Queries/reads used: direct reads of `animal-enterprises.ts` (full), `crop-animal-expansion.ts:460-720`, `lifecycle-chains.ts:290-349`, `systems.ts:100-149`, `market-sale-paths.ts:474-710`, `lender.ts:825-869`; `grep "fishGrade|pondActionInSeason|fishLienSaleGuard"`, `grep "aerate_fish_pond|treat_fish_pond|manage_fish_pond"`, `grep "fishLotConsumptionBlock"`.

Evidence-class summary: corrected and new claims are source-verified; none is runtime-probed or committed-artifact.
