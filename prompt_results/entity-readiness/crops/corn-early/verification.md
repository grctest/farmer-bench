# Verification - corn early hybrid

## Method

Source-first audit of the current working tree under `/workspace/farmer-bench`. Findings were formed from `src/` and catalog data before any prior `agent-readiness*/`, `code-quality*/`, sales or environmental audit was consulted; the target folder's older run was deleted unread. `lat.md/` sections were read for design intent (`crops`, `crop-operations`, `catalog*`, `land-water`, `weather`, `nutrient-herd-detail`, `scheduler`, `machinery-labor`, `marketing-channels`, `events-markets`, `finance*`, `tool-*`, `enterprise-economics`, `scoring`, `invariants`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Evidence classes used

- **source-verified** - read directly in current source/catalog; every material claim in this audit.
- **committed-artifact** - none used as proof of current behaviour.
- **runtime-probed** - none.
- **historical** - none used to establish status.

## Recorded run configuration

No run was executed. If one is executed later, record: seed 1, ruleset `realism_v1`, opening scenario with one owned field and `corn_early` seed, horizon 365 days. No dispatcher probe was authorised; all execution claims are source-derived and marked "not re-probed".

## What was traced

- Catalog: `corn_early.json`, `varieties.json`, `grain-handling.json`, `CROP_IDS`, `loadCropCatalog`, `findCropDefinition`, `SEED_POPULATION_BANDS`.
- Aliases: `SEED_BUSHEL_CROP`, `waterStressCropIdFor`, `grainHandlingProfileIdFor`, `assertLotSaleable`, nutrient shapes/baselines/removals, `MULCH_BONUS_CROPS`, `specialtyIdentityGates`.
- Engine: `phenology.ts`, `agronomy.ts`, `yield.ts`, `timing-curves.ts` (`PLANTING_SLOPES`, `CALIBRATED_PLANTING_WINDOWS`, `FINAL_PLANTING_DAYS`, `finalPlantingCoverage`, `crustingEmergenceLossFraction`, `greenSnapFactor`), `calibrated-finance.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `crop-quality.ts`, `market-sale-paths.ts`, `elevator.ts`.
- Tools: `field-work.ts`, `registry-work-order-planting.ts`, `inputs.ts`, `machinery-configure.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `storage.ts`, `observability.ts`.
- Plumbing: `state/invariants.ts`, `observe-views.ts`, `scoring.ts`, `tick.ts`, `core/units.ts`, `validity/authority-map.ts`.
- Caller checks: `greenSnapFactor`, `crustingStandFactor`, `advanceStandDayWithClimate`, `grainPathCleanoutMetFor`, `waterStressFactor`, `lodgingLossFactor`, and the planting/insurance window records.

## Not re-probed

- No `bun test`, no full `bun run check`, no `lat check` chain.
- No app run, dispatcher probe, scheduler probe or live model provider.
- No fixed-seed `corn_early` season; the frost-escape thesis was not executed.

## Limitations

- Source-only evidence can prove a defect (e.g. a dead helper, an insurance-identity contradiction) but cannot prove a dispatcher path succeeds.
- Whether the hybrid actually escapes frost is a weather outcome; only a run can show it.
- The economic result is unestablished.
