# Stage 2 — Extreme signal

Question: can hail, derecho and blizzard actually occur with real intensity?

## Design intent

`lat.md/events-markets.md#Events` says the catalog owns probabilities and `CALIBRATED_EXTREMES` owns return intervals/impact bands with `extremeEnabled` gating heavier scenarios.

## What works (source-verified)

- `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` (`:283-357`) publishes `derecho` (15–20 y; `outageDays` 5–14), `major_flood`, `severe_drought`, `heat_dome`, `severe_hail` (1-in-3 swath band, `stageDependentLoss` 0.4–1), `late_spring_frost`, `early_autumn_freeze` and `blizzard` (1-in-4; hauling halt 3–5 days). `#extremeAnnualProbability` (`:360-368`) converts interval midpoints to annual rates; `#extremeEnabled` (`:375-380`) gates packs.
- `#DEFAULT_ENABLED_EXTREME_PACK` (`:371-372`) enables every calibrated extreme by default. `createEventSystem` reads the pack from `state.climate.enabledExtremePack`, then `runConfig.enabledExtremePack`, then the default (`events.ts:301-304`).
- Event probabilities are catalog-owned: `lat.md/events-markets.md#Events` lists derecho 0.057, hail 0.20, blizzard 0.25, storm 0.35; `createEventSystem` converts annual probability to per-tick probability (`events.ts:305-314`).
- `src/farmbench/engine/events.ts#eventSeverityMagnitude` (`:89-98`) maps low/medium/high to 0.4/0.7/1 and amplifies compound overlap up to 1.

## What is broken / missing for an AI agent

- `CALIBRATED_EXTREMES` has no **structure-damage severity band**; structure loss uses one generic `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` scaled by severity (`infrastructure-assets.ts:101,773-778`), so the published calibrated bands cannot be reconciled with the NAV haircut an agent observes.
- `extremeEnabled` only checks membership in a caller-supplied pack; it is not itself a probability gate, and the catalog id `major_flood` vs event id `flood` requires a mapping the tool surface does not publish.

## How to fix

- Add a `structureConditionLossPct` band to derecho/severe_hail/blizzard entries and read it in `applyStructureWeatherDamage`.
- Publish the extreme-id→event-id mapping in `get_enterprise_status` or `get_climate`.
