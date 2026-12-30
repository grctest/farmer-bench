# 1. Orientation

## Scope

Weather forecast, sale-ready animals, processor pickup schedule and channel terms —
does the agent see pickup risk ahead of committing a sale?

## What exists

- **Weather forecast.** `get_weather_forecast`
  (`src/farmbench/tools/registry/observe.ts#get_weather_forecast`, lines 557–690)
  returns 1–7 daily point forecasts with p10/p50/p90 bands from
  `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` (line 757).
  A `weather_premium` subscription widens the band detail; the free tier gets coarse
  bands. The observation also embeds a 3-day
  `weather.forecastOutlook` and a wet/dry `weather.forecastBand`
  (`src/farmbench/engine/observe-views.ts`, lines 3435 and 3462).
- **Pickup schedule and risk.** `get_herd_status`
  (`src/farmbench/tools/registry/foundation.ts#herdStatus`, lines 342–405 and
  732–750) publishes `processorPickupDue` (id, due day/year, amount, head, prior miss
  count, cumulative missed cents) plus `processorPickupRisk`,
  `processorPickupMissProbability`, `processorPickupWeatherSeverity` and
  `processorPickupForcedMiss`. The risk is computed with the same
  `processorPickupRisk` helper the Night outcome uses
  (`src/farmbench/engine/livestock-health.ts`, line 428), so band and settlement share
  constants (`PICKUP_FORCED_MISS_PRECIP_MM = 28`, `PICKUP_FORCED_MISS_TMAX_C = 35`,
  `PICKUP_BASE_MISS_PROBABILITY = 0.03`, `PICKUP_WEATHER_MISS_PROBABILITY = 0.25`).
- **Channel terms.** `get_processor_queue`
  (`src/farmbench/tools/registry/markets.ts`, line 2593 →
  `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageProcessorQueue`)
  publishes daily head capacity, slots and remaining capacity. Processor standing
  (`processorPriceMultiplier`, `processorTermsMultiplier`) is exposed in the sales
  observation (`src/farmbench/engine/observe-views.ts`, lines 2966–2982), and the
  welfare-certification card lists processor outlets (lines 1452–1455).
- **Channel argument surface.** `sell_product` accepts `channel: 'processor'` plus
  `schedulePickup`, `pickupDay` and `pickupYearIndex`
  (`src/farmbench/tools/input-schema-fallbacks.ts`, lines 304–322; handler at
  `src/farmbench/tools/livestock/registry-livestock-sales.ts`, lines 563–636).

## What is broken or missing for an agent

1. **False all-clear for pickups more than 7 days out (Medium).**
   `herdStatus` computes `horizonDays` in absolute terms and passes it straight to
   `forecastWeatherWithConfidence` (lines 373–381). The engine rejects
   `horizonDays > 7` (`src/farmbench/engine/weather.ts#forecastWeather`, lines
   686–692). The bare `catch` (lines 396–403) converts the throw into
   `missProbability: 0, forced: false, riskBand: 'low'`. Runtime probe on `seed1`
   with a fixed pickup:

   | Days to pickup | `processorPickupRisk` | `processorPickupMissProbability` |
   |---|---|---|
   | 2 | low | 0.03 |
   | 5 | low | 0.03 |
   | 7 | medium | 0.1325 |
   | 8 | **low** | **0** |
   | 14 (default) | **low** | **0** |

   The same catch also fires for a pickup booked into the next crop year because
   `targetDay − issuedDay` is negative. In practice the default pickup is
   `state.clock.day + 14`, so the tool advertises *no weather risk* for the normal
   booking horizon.
2. **Risk read ahead of the booking is a truth peek, not a forecast (Medium).**
   The herd block inside `buildObservation` (`src/farmbench/engine/observe-views.ts`,
   lines 6560–6589) prices `processorPickupRisk` from `weatherForStateRead` for the
   future due day — actual generated weather, not a forecast. Probe: a pickup due on
   day 102 returned `riskBand: 'high'` on day 1, matching the real 37.4 mm storm; the
   agent can read a 100-day weather oracle for free. See
   [06-observation.md](06-observation.md).
3. **No pre-emptive change to a booked pickup (Medium).** No tool can reschedule or
   cancel a `kind: 'processing'` item. The agent can only set `pickupDay` at booking
   time; if the forecast turns bad afterwards, the only outcome is the Night miss.
4. **Forecast window vs booking default (Low).** `get_weather_forecast` caps at 7
   days and refuses cross-year targets, while the default pickup is 14 days out.
   The agent has no published long-range risk band, so it must pass a manual
   `pickupDay` inside the 7-day window to exploit the forecast at all.

## Stage status

- Outcome: **partial**
- Evidence: `source-verified` + `runtime-probed`
- Fixes: F-01 (false all-clear), F-02 (future-weather lookahead), F-03 (no pre-emptive
  reschedule), F-04 (forecast window vs default pickup) in
  [findings-and-fixes.md](findings-and-fixes.md).
