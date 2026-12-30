# 5. Delivery

Do the indices and danger flags reach the agent through observation and tools
before losses?

**Status: works through the observation and `get_herd_status`; forecast delivery
is partial.**

## Where the indices arrive

| Surface | Fields | Source |
|---|---|---|
| `observation.herds[]` (flat herd block) | `thi`, `windChillC`, `heatDanger`, `coldDanger`, `thermalThreshold`, `heatCeilingC`, `heatFertilityCeilingC` | `observe.ts:6241` + `observe-views.ts:6263` |
| `observation.v6.herds[]` | same projection | `observe-views.ts:6378` |
| `observation.weather` | `tMinC`, `tMaxC`, `windMs`, `relativeHumidityPct`, 3-day `forecastOutlook` | `observe.ts:4440`, `observe-views.ts:3435` |
| `get_herd_status` | `thermal: { thi, windChillC, heatDanger, coldDanger, heatThreshold, coldThreshold, shelterKind }` | `foundation.ts:624` |
| `get_weather_forecast` | raw p10/p50/p90 bands for 1–7 days; **no THI / wind chill** | `registry/observe.ts:557` |
| Alerts | species-gated heat windows, cold newborn risk, water freeze | `observe-alerts.ts:2018`, `2044`, `3519` |
| Notices | `COLD_STRESS_DANGER`, `THERMAL_SHELTERED`, `HERD_ATTRITION` | `livestock-tick.ts:296`, `309`, `961` |

The observation is the same projection consumed by prompts, tools and scoring
(`buildObservation`, `src/farmbench/engine/observe.ts:5509`), so the thermal
fields are deterministic and bounded.

## Lead time against the loss

- The thermal tick runs every phase but settles thermal loss at Night
  (`heatLossCents` and mortality are `night`-gated in `livestock-tick.ts:895`).
- The observation's weather and `herdClimateProjection` read the *current* day's
  weather (`weatherForStateRead`), so the morning observation already shows the
  day's `heatDanger` / `coldDanger` — hours before the Night settlement.
- Heat forecast alerts extend lead time by 1 day for layers and 3–5 days for
  broilers/feedlots. Cold has no forecast alert (see `03-cold-index.md`).

## What works

- Both indices and the four danger fields are delivered through two independent
  surfaces (the observation herd block and the `get_herd_status` tool) with the
  same underlying helper, so the two cannot drift.
- Runtime probe (seed 1, day 1) confirmed the fields appear on both surfaces and
  agree with the raw weather.

## What is broken or missing

- **No enabling tool on the danger booleans** (Medium): `heatDanger` and
  `coldDanger` are bare booleans. The `enablingTool` convention used by alerts
  and deadlines (`noticeEnablingTool`, `domainAlert`) is not applied to these
  fields, so the observation does not tell a model which call clears the flag.
- **Forecast tools do not carry the indices** (Low): `get_weather_forecast` and
  the observation `forecastOutlook` expose raw temperature/humidity/wind bands
  only. A model reasoning from the forecast must re-derive THI and wind chill,
  and the formulas are not in `lat.md`.
- **Heat alerts are species-gated and medium-severity** (Medium): see
  `04-danger-flags.md`.
- **`COLD_STRESS_DANGER` is a post-event notice** (Medium): delivered in the
  same tick that applied the penalty. The pre-event signal is only the
  `coldDanger` boolean in the observation.
- **`get_weather_forecast` has no thermal text** (Low): the tool's description
  documents only temperature and rain bands; it does not mention that the
  reader should compute THI or wind chill.

## Fix

1. Attach `enablingTool: 'manage_livestock action:shelter'` to each published
   `heatDanger` / `coldDanger` field (or publish a paired `thermalAlert`).
2. Add `thi` / `windChillC` / `heatDanger` / `coldDanger` to each
   `forecastWeatherWithConfidence` row in `get_weather_forecast`, reusing
   `heatStressIndex`/`coldStressIndex` so forecast and observation agree.
3. Add `lat.md` documentation for the thresholds and formulas.
4. Raise heat-window alert severity to `high` to survive `selectPromptAlerts`
   truncation.

See [findings-and-fixes.md](findings-and-fixes.md) F-3, F-4 and F-5.
