# 6. Observation

## Scope

Do pickup risk and discount signals surface in time to change the sale decision?

## What exists (source-verified)

- **Observation herd block.** `buildObservation` (`src/farmbench/engine/observe.ts`)
  projects herds through `projectHerdBlocks`
  (`src/farmbench/engine/observe-views.ts`, line 6287). Lines 6560–6589 attach
  `processorPickupRisk` from the next `processing` scheduled item for that species.
  The value is only the `riskBand` string (`low`/`medium`/`high`).
- **Herd status tool.** `get_herd_status`
  (`src/farmbench/tools/registry/foundation.ts#herdStatus`, lines 342–405 and
  732–750) returns `processorPickupDue`, `processorPickupRisk`,
  `processorPickupMissProbability`, `processorPickupWeatherSeverity` and
  `processorPickupForcedMiss`. This is the only surface that publishes the
  probability and the forced flag.
- **Weather ahead.** The observation publishes a 3-day `weather.forecastOutlook`
  with p10/p50/p90 bands and a wet/dry `forecastBand`
  (`src/farmbench/engine/observe-views.ts`, lines 3435 and 3462);
  `get_weather_forecast` extends that to 7 days
  (`src/farmbench/tools/registry/observe.ts`, lines 557–690).
- **Miss and discount signal after the fact.** A missed pickup emits a
  `PROCESSOR_PICKUP_MISSED` notice (mapped to `sell_product` in
  `src/farmbench/engine/observe-alerts.ts`, line 5638); `processorPickupDue` then
  carries `pickupMissCount` and `missedPickupCents`. Processor standing/terms are
  exposed in the sales observation (`observe-views.ts`, lines 2966–2982).
- **Herd detail projection.** `herdDetailView` (`observe-views.ts`, lines 6210–6258)
  copies a whitelist of herd fields and does not include `processorPickupRisk`.

## Runtime probes

- **Future-weather lookahead (F-02).** On `seed1` at day 1, a pickup scheduled for
  day 102 (101 days out) made `buildObservation` return
  `herds[0].processorPickupRisk = 'high'`. Actual day-102 weather is 37.4 mm rain — a
  forced miss. The observation is reading truth, not a forecast: the forecast cannot
  even reach day 102 (`get_weather_forecast` max 7 days).
- **False all-clear (F-01).** `get_herd_status` horizon sweep on `seed1`:

  | Days to pickup | risk | missProbability | forced |
  |---|---|---|---|
  | 2 | low | 0.03 | false |
  | 5 | low | 0.03 | false |
  | 7 | medium | 0.1325 | false |
  | 8 | low | **0** | false |
  | 10 | low | **0** | false |
  | 14 | low | **0** | false |

  A pickup booked into the next crop year also returns 0 (the forecast call rejects
  it and the `catch` swallows the error).
- Observation `weather.forecastOutlook` covers only 3 days; the default pickup is 14
  days out.

## What is broken or missing for an agent

1. **Observation leaks exact future weather (Medium, F-02).** The risk band is
   computed with `weatherForStateRead` at the future due date
   (`observe-views.ts`, lines 6572–6580) rather than the forecast helper. This gives
   an agent a free long-range oracle that contradicts the 7-day forecast economy and
   makes the risk band trivially gameable (always book on a `low` band).
2. **`get_herd_status` reports a false all-clear for pickups > 7 days out (Medium,
   F-01).** The bare `catch` returns `riskBand: 'low', missProbability: 0` for any
   error, including the engine's `horizonDays` range error. This is the worst
   failure mode: the agent is told "no risk" while a storm is actually due.
3. **Inconsistent surfaces (Low, F-07).** Only `get_herd_status` exposes
   `missProbability`/`forced`; the observation exposes just a band. An agent reading
   the observation cannot see how close a pickup is to the 28 mm / 35 °C forced
   threshold, and the observation's band can disagree with `get_herd_status` (it does
   at > 7 days, by construction).
4. **Herd detail projection drops the field (Low, F-08).** `herdDetailView` omits
   `processorPickupRisk`, so a tool or UI that renders `detail` loses the risk band.
5. **No discount forecast.** The discount is only visible after a miss (notice +
   `missedPickupCents`). There is no "expected payout at forecast risk" number on the
   pickup row.

## Verdict

- Outcome: **fail** — risk *is* surfaced, but the two surfaces disagree: the
  observation peeks at exact future weather, and the one tool that carries a
  probability reports zero risk beyond the 7-day forecast window (including the
  default 14-day pickup). Neither gives the agent a trustworthy forward-looking pickup
  risk at the booking horizon.
- Evidence: `source-verified` + `runtime-probed`.
