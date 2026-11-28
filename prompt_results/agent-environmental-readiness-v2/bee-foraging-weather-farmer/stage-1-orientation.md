# Stage 1 — Orientation (bee foraging weather)

## Intent

`lat.md/weather.md` and `lat.md/livestock.md` intend that the agent sees temperature, rain, wind and the current forage index at each hive through `get_apiary_quality` and observation alerts.

## Verified implementation

- `projectApiaryBlocks` (`observe-views.ts:2281-2354`) publishes `forageIndex` computed from live `weatherView` (tMax/tMin/wind/precip, blooming, smoke, drought) at `:2341-2354`, plus `inBloom`, `placement`, `sitingHazardFactor`, `driftExposureFactor`, `feedEtaTicks`. `source-verified`.
- The bees-actions registry reports forage through `forageIndex` (`registry-livestock-bees-actions.ts:1506-1528`). `source-verified`.
- Generated schema keys cover bee action arguments (`input-schema-fallbacks.ts#fallbackArgKeysFor:881-896`). `source-verified`.

## Verdict

**Works.** The agent can see the weather-exposed nectar baseline before honey is lost.
