# Stage 1 - Orientation

Design basis: `lat.md/land-water.md#Water operations`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`, `lat.md/weather.md#Forecasts`, `lat.md/livestock-systems.md` (rotation/grazing gates).

## What works (source-verified)

- `get_weather_forecast` (`src/farmbench/tools/registry/observe.ts`, entry at line ~500) publishes 1-7 day point forecasts with coarse free bands and tighter central-80% bands under a `weather_premium` subscription. It fails closed with `WEATHER_SEED_UNAVAILABLE` when no run seed is supplied (lines ~521-528) - the freeze threat is foreseeable from state.
- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts`, `herdStatus` ~line 304) publishes per herd: the `reserveQualityReport` roll-up (`reserves`, line ~490), `water.frozenFraction`, `drinkableWaterL`, `drinkableSharePct`, `heaterEffective`/`waterHeated` (lines ~615-638), and the raw persisted `waterQuality`.
- `manage_water_ops action=status` (`src/farmbench/tools/registry/water-operations.ts` lines ~346-406) returns frost arms with remaining nightly capacity, the last three trough checks, heated troughs, active frost guards, pivot uniformity, drainage outlets and water-ops alert ids.
- Paddock water is visible: the observation's graze readout carries `waterHeated` and a rotation verdict (`src/farmbench/engine/observe-views.ts#paddockCleanReadout`, lines ~866-943), and `check_rotation` returns `drinkableWaterShare` (`src/farmbench/tools/registry/housing.ts`, lines ~823-827).
- A freeze-specific alert exists for herds: `water:freeze:<id>` fires when the persisted frozen fraction is >= 0.5, with `manage_water_ops` as the enabling tool (`src/farmbench/engine/observe-alerts.ts`, lines ~1778-1786).

## Gaps for an agent

- No single freeze-threat card joins forecast tMin, frozen share, reserve cover and heater state. The frozen share in `get_herd_status` is the persisted stamp from the last Night tick (`herd.waterQuality.frozenFraction`); a herd that has never had a water tool called shows 0% frozen even on a -20 C day, and the fallback at `foundation.ts` lines ~459-462 computes `waterFreezeFraction(tMinC)` without the heater flag.
- `manage_water_ops action=status` publishes the water-ops seam only - not `waterSystemStatus` per herd (supply litres, live freeze fraction, heater effective). Those appear only in `get_herd_status`.
- `effectiveWaterHeated` is not the single heating source the design promised; three different heating expressions exist (finding SW-3).
- There is no forecast-driven freeze alert before the loss night (finding SW-2).

## Verdict

**Exposed but orientation is incomplete**: the forecast and status reads exist, but the freeze state an agent reads is partly stale and split across two tools.
