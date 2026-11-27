# Stage 6 — Weather coupling

## Question

Do field weather and downwind drift shift which cells receive the local spray, and does a hail day change the observed outcome?

## Intended contract (docs)

`lat.md/weather.md#Field weather:19-23` says fields see local variation — hail swaths, drift exposure and per-cell weather — and that hail and drift damage feed crop and spray outcomes. It names `fieldWeather`, `hailSwathForDay`, `cellWeatherInputs`, `driftSetbackDistanceM` and `driftDepositionFactor`. `lat.md/spatial-internals.md#Cell nutrient and spray health` names `sprayDamageForDeposit` and `bufferMaskBlocked`; `lat.md/crop-operations.md#Interventions:7-11` grades drift and spray coverage.

## What works

- Field weather is seeded and observable: seed-1 day 60 has wind 4.2 m/s toward 298°, day 200 wind 4.5 m/s toward 141° (`p03` `D_buffersDriftWeather`). `get_drift_risk` returns `windMs`, `windDirectionDeg`, `driftComplaintRisk` and neighbours (`p03` `F_tools`).
- Hail swaths are seeded and correlated across cells: with probability 0.5, seed-1 day 60 produced an active swath (`centreU 0.475`, `halfWidthU 0.097`, `peak 0.991`); day 200 produced an inactive swath (`p03`). `cellWeatherInputs` and `hailSwathForDay` are live in `grid-tick.ts:409,439` for per-cell weather deltas.
- The drift transport helper works in isolation: calm wind (0 m/s) → 0 loss / 0 downwind deposit; 8 m/s → `driftLossFactor 0.417` and `downwindDepositLPerAcre 2.5` from a 6 L/ac pass (`p03`). `driftSetbackDistanceM`/`driftDepositionFactor` are live in the whole-field settlement path (`crop-operations.ts:581-598`, `crop-interventions.ts:230-268`) and in the bee drift path (`bees.ts:821-825`).

## What is broken or missing for an AI agent

- **The live partial-spray path never passes weather to the deposit.** `sprayDriftTransport` is only invoked inside `applySprayToZones` when `input.driftLossFactor === undefined && input.windMs !== undefined` (`spatial-nutrients-spray-health.ts:779-787`). Its sole live caller is `crop-zone-commit.ts:381-389`, which passes `fieldId`, `workOrderId`, `productId`, `rateLPerAcre`, `targetZoneIds`, `yearIndex`, `day` — **no `windMs`, no `driftLossFactor`, no `calibrationErrorPct`**. Consequently `driftTransport` is `null`, `driftLossFactor` is `undefined`, and `sprayDepositLPerAcre` returns the full rate.
- Dispatcher confirmation: the over-rate 6 L/ac spray logged `depositLPerAcre: 6` with **no `driftLossFactor` and no `downwindDepositLPerAcre` keys**, despite field weather on that day having a non-zero wind (`p04a` `RESULT`; contrast `p03` `driftWindy`). A calm day and a windy day produce the same local spray outcome through the public tool surface.
- **Hail does not change the spray outcome.** `hailSwathForDay`/`cellWeatherInputs` feed grid cell water/temperature and quality, not `sprayDamageForDeposit` or `applySprayToZones`. The day-60 active swath and day-200 inactive swath therefore cannot shift which cells receive the local spray; the agent sees a hail day only through grid quality/alerts, not through the application it just made.
- The agent cannot infer the omission from the tool surface: `spray_field`'s description mentions optional `bufferM` and `stopRule {windKphMax, rainRisk}`, but those feed the label/stop gate, not the deposit math; no result field reports the actual drift loss applied.

## Fix

1. At `crop-zone-commit.ts:381-389`, supply `windMs` from `fieldWeather(dailyWeather(seed, day), seed, field.id, day).windMs` and a downwind receptor distance from field geometry; optionally thread `calibrationErrorPct` from machine calibration. This activates `sprayDriftTransport` and makes `driftLossFactor`/`downwindDepositLPerAcre` appear in the zone log.
2. Route `hailSwathForDay`'s per-cell intensity into the same per-cell spray deposit/quality channel (or document explicitly that hail is a quality-only effect) so a hail day changes the observed partial-spray outcome.
3. Add a `drift`/`hail` view to `get_spray_stop_status`/`get_zone_detail` showing the loss factor actually used, so an agent can verify wind and hail affected the pass.

## Evidence citations

`p03.out` `D_buffersDriftWeather`, `F_tools`; `p04a.out` `RESULT` (log deposit 6, no drift keys); `p06.out` `sprayDriftTransport` called only at `spatial-nutrients-spray-health.ts:781`; `src/farmbench/engine/crop-zone-commit.ts:371-389`; `src/farmbench/engine/spatial/grid-tick.ts:409,439`; `src/farmbench/engine/crop-operations.ts:581-598`; `lat.md/weather.md#Field weather:19-23`.
