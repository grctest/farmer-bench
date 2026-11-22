# Stage 1 - Orientation: can the agent see the gate inputs?

## Intended behavior

`lat.md/compliance-trade#Application label checks` says product labels are enforced as data: wind, buffer, stage, re-entry, and resistance decide legality. `lat.md/tools#Observations` says `buildObservation` projects field truth and alerts into one compact view; `lat.md/weather#Daily weather` and `#Forecasts` supply wind and confidence bands for planning.

## What works now

- The observation and read tools expose the *stage* side of the gate: `buildObservation` publishes `crop.id` and `crop.stage` per field (`src/farmbench/engine/observe.ts:659-663`), and `get_field_status` echoes `crop`, `gddAccrued`, and `zoneCount` (probe: `get_field_status` OK on F-001).
- `get_weather_forecast` is live and bounded to a 1-7 day window: probe with `{days: 3}` returned point and p10/p50/p90 bands including `windMs` and `windDirectionDeg` for each target day. This is the only current-weather/forecast route to the wind and direction inputs used by `checkApplicationLabel`.
- `get_community` exposes every neighbour's standing band and complaint count, which is the sensitive-target context behind drift (`src/farmbench/tools/registry/community.ts`; probe returned the apiary, creek, town, orchard, and their standing).
- `get_management_zones` and `get_field_status(include_zones)` expose zone geometry once a `soil_test` with `samplingMode: 'precision_grid'` has created zones.

## What is broken or missing now

- `buildObservation` does **not** publish `field.distanceToWaterM`, `field.rei.untilTick`/`untilDay`, `field.sprayRateByProduct` (annual applied rate), pest resistance, or `sprayDamage` (`src/farmbench/engine/observe.ts:648-683`; a case-insensitive scan of the file finds no `rei`, `distanceToWater`, or `resistance` key). The agent can see the crop stage but not the other four gate inputs.
- There is no "current field weather" read; wind/direction only arrive through the forecast tool, and the booking path recomputes weather internally from the run seed (`src/farmbench/tools/work-order-label-checks.ts:105-116`) rather than from what the agent was shown.
- The legal context that makes zone blocks fire - `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM` - is only accepted as an *input argument* to `spray_field` (`src/farmbench/tools/registry-work-orders.ts:1038-1066`), not published by any read tool. An agent cannot derive it from the observation.
- No tool exposes the label table itself (see [stage-2-label-table.md](stage-2-label-table.md)).

## Exact fixes

1. In `src/farmbench/engine/observe.ts#buildObservation`, extend the per-field view with `distanceToWaterM`, `rei` (`untilTick`, `untilDay`, `untilYearIndex`), `sprayRateByProduct`, `sprayDamage`, and a `pestResistance` factor derived from `sprayApplications`; keep them optional so standard-state hashes are unchanged when absent.
2. Mirror those keys in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` / `get_field_status` so a text-only caller can batch one read before spraying.
3. Add a `get_field_spray_conditions` read that returns the same `ApplicationConditions` the gate will use (wind mph, wind-toward-sensitive bearing, temperature, dry hours, inversion), so the agent sees exactly what the checker sees instead of recomputing from forecast confidence bands.
4. Publish the legal context (`harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays`, `distanceToSensitiveM`) in the same read, with enabling tools for missing values.
