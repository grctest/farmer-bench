# Verification - fish pond / aquaculture

## Method

Source-first audit of the current working tree under `/workspace/farmer-bench`. Findings were formed from `src/` and catalog data before any prior `agent-readiness*/`, `code-quality*/` or sales/environmental audit was consulted; the target folder's older run was deleted unread. `lat.md/` sections were read for design intent (`livestock`, `livestock-systems`, `land-water`, `environmental-systems`, `season-workflows`, `scheduler`, `state-seams`, `persistence-formats`, `weather`, `marketing-channels`, `events-markets`, `finance*`, `tool-*`, `enterprise-economics`, `scoring`, `invariants`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Evidence classes used

- **source-verified** - read directly in current source/catalog; every material claim in this audit.
- **committed-artifact** - none used as proof of current behaviour.
- **runtime-probed** - none.
- **historical** - none used to establish status.

## Recorded run configuration

No run was executed. If one is executed later, record: seed 1, ruleset `realism_v1`, opening scenario with one owned field converted to a 1-acre pond, horizon 365 days. No dispatcher probe was authorised; all execution claims are source-derived and marked "not re-probed".

## What was traced

- Tools: orders 149, 149.5, 150, 151, 152, 152.5, 152.6, 152.7 in `src/farmbench/tools/registry/crop-animal-expansion.ts`; `activate_work_order` in `src/farmbench/tools/registry/scheduler.ts`.
- Engine: `src/farmbench/engine/animal-enterprises.ts` - `buildFishPond`, `stockFishPond`, `advanceAquacultureNight`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond`, `createFishHarvestWorkOrder`, `harvestFishPond`, `sellFish`, `fishGrade`, `fishLotConsumptionBlock`, `pondOxygenPct`, `pondDiseasePressure`, `pondDroughtSeverity`, `pondWaterSupplyL`, `fishPondStatus`, `fishPondFieldBuildBlock`.
- Seams: `systems.ts#createAquacultureSystem`, `tick.ts#CANONICAL_SYSTEM_ORDER`, `lifecycle-chains.ts#AQUACULTURE_SEASON_CHAIN`, `care.ts#CARE_TASK_SPECS`/`#recordCareTask`, `scheduler/index.ts` (fish harvest settlement skip), `market-sale-paths.ts#settledLotPriceCents`, `food-safety.ts#lotConsumptionBlock`, `scoring.ts#scoreFarmRun`, `state/invariants-extra.ts`, `crop-animal-expansion.ts`, `catalog/schemas.ts#ANIMAL_IDS`.
- Caller checks: `pondWaterDeliveredL`, `pondDroughtSeverity`, `residueLb`, `'fish'` product consumers, `CARE_TASK_SPECS.pond`.

## Not re-probed

- No `bun test`, no full `bun run check`, no `lat check` chain.
- No app run, dispatcher probe, scheduler probe or live model provider.
- Weather draws, mortality rolls and the fixed-seed economics were not executed; stage-12 arithmetic is from the source formulas and constants.

## Limitations

- Source-only evidence can prove a defect (e.g. the C dead end, the unrelieved stocking account) but cannot prove a dispatcher path succeeds.
- Water supply from wells/rights was read but not reconciled against the whole-farm water balance, which is outside this entity.
- The economic result is unestablished: no fixed-seed pond year was run.
