# Verification - corn

## Method

Source-first audit of the current working tree under `/workspace/farmer-bench`. Findings were formed from `src/` and catalog data before any prior `agent-readiness*/`, `code-quality*/`, sales or environmental audit was consulted; the target folder's older run was deleted unread. `lat.md/` sections were read for design intent (`crops`, `crop-operations`, `land-water`, `weather`, `nutrient-herd-detail`, `scheduler`, `machinery-labor`, `marketing-channels`, `events-markets`, `finance*`, `tool-*`, `enterprise-economics`, `scoring`, `invariants`), plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish status.

## Evidence classes used

- **source-verified** - read directly in current source/catalog; every material claim in this audit.
- **committed-artifact** - none used as proof of current behaviour.
- **runtime-probed** - none.
- **historical** - none used to establish status.

## Recorded run configuration

No run was executed. If one is executed later, record: seed 1, ruleset `realism_v1`, opening scenario with one owned field and corn seed, horizon 365 days. No dispatcher probe was authorised; all execution claims are source-derived and marked "not re-probed".

## What was traced

- Catalog: `src/farmbench/catalog/data/crops/corn.json`, `corn_early.json`, `grain-handling.json`, `schemas.ts#CROP_IDS`, `crops.ts#loadCropCatalog`/`#findCropDefinition`/`#cropCalendarWindow`, `seed-populations.ts`, `varieties.ts`, `provisional.ts`.
- Engine: `phenology.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `yield.ts`, `timing-curves.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`, `fertilizer.ts`, `crop-operations.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-zones.ts`, `crop-kill-gates.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `bin-entry.ts`, `market-sale-paths.ts`, `elevator.ts`, `specialty-contracts.ts`, `varieties.ts`, `work-windows.ts`, `tillage-policy.ts`, `soil.ts`, `bees.ts` (pollination/hive hazard).
- Tools: `field-work.ts`, `registry-work-order-planting.ts`, `machinery.ts`, `machinery-configure.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts`, `storage.ts`, `inputs.ts`, `quotes.ts`, `w3-read-tools.ts`, `observability.ts`, `scheduler.ts`.
- State/plumbing: `state/invariants.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `ledger.ts`, `tick.ts`, `core/calendar.ts`, `core/units.ts`, `validity/authority-map.ts`.
- Caller checks: `greenSnapFactor`, `crustingStandFactor`, `advanceStandDayWithClimate`, `grainPathCleanoutMetFor`, `waterStressFactor`, `lodgingLossFactor`, `gddToMaturity`, `WATER_STRESS_KY`, and the harvest/storage/sale helper batch.

## Not re-probed

- No `bun test`, no full `bun run check`, no `lat check` chain.
- No app run, dispatcher probe, scheduler probe or live model provider.
- Weather draws and the fixed-seed economics were not executed; stage-13 arithmetic is from catalog constants.

## Limitations

- Source-only evidence can prove a defect (e.g. an uncalled helper) but cannot prove a dispatcher path succeeds.
- The crop code is shared across 17 crops; this audit followed the corn path and the shared authorities it uses, and checked named helpers across `src/farmbench`.
- The economic result is unestablished: no fixed-seed corn year was run.
