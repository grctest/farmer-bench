# Stage 1 - Orientation

Re-audit, static only: no runtime probe, no 365-day run. Evidence labels:
**source-verified** unless stated otherwise.

## What works (source-verified)

- `get_climate` reports the active regime record, bounded history and matching
  catalog definition (`src/farmbench/tools/registry/advanced-systems.ts#climateTool`,
  lines 2884-2910), so the regime is visible before hives are committed.
- `get_extreme_outlook` publishes the heat-dome annual probability,
  `armedThisYear`, the 32 C trigger, `requiredHotDays: 5`, the current
  `hotDayStreak`, minimum duration, the pollination-loss band and, when a dome
  is active, its `impactBandMidpoint`/`tMaxUpliftC`
  (`src/farmbench/tools/registry/events.ts`, lines 99-190). Its
  `enablingTool` is `get_events`.
- `get_events` publishes active and armed events with their stage
  (`src/farmbench/tools/registry/events.ts`, lines 91-94).
- `get_field_status` publishes stand stage, `floweringHotDays`, `pollinationPct`
  and water-stress readouts (`src/farmbench/engine/observe-views.ts`, lines
  3853-3855 and 3323-3325).
- The observation apiary block publishes `forageIndex`, `inBloom`,
  `nectarWindow`, `bloomCalendar`, varroa season, winter risk and split gates
  (`src/farmbench/engine/observe-views.ts#projectApiaryBlocks`, lines
  4323-4492). `get_apiary_quality` publishes forage index, drought severity,
  water, varroa, winter risk and buyer standing
  (`src/farmbench/tools/registry/foundation.ts#apiaryQuality`, lines 778-900).
- Forecasts carry p10/p50/p90 bands and a published uncertainty label
  (`lat.md/weather.md#Forecasts`).

## Gaps for an agent

- **Published drought severity can contradict the severity the apiary tick
  uses.** `get_apiary_quality` publishes
  `droughtActive ? droughtSeverityForState(state) : 0`
  (`foundation.ts`, lines 789-790 and 885). `droughtSeverityForState` returns
  0 unless a drought *event* is active (`src/farmbench/engine/water-rights.ts`,
  lines 393-402), while the apiary tick charges 0.6 for a drought *regime* and
  0.8 for any drought event (`src/farmbench/engine/bees.ts`, lines 1111-1121).
  In a regime-only drought the card says 0 while forage is cut to 25%.
  (Medium, N5)
- **No apiary heat-at-bloom alert or card.** The only apiary alert family is
  storage taint/hold (`src/farmbench/engine/observe-alerts.ts#apiaryStorageAlerts`,
  lines 2735-2775). The crop flowering-heat alert points at
  `get_field_status` only (lines 1346-1379), and `heat_dome` is deliberately
  skipped by the staged watch/warning notices
  (`src/farmbench/engine/events.ts`, line 310). (Low, N7)
- **The main `ApiaryObservation` carries no drought severity field** even
  though its `forageIndex` is computed from a severity
  (`src/farmbench/engine/observe.ts`, lines 1662-1728 versus
  `observe-views.ts`, line 4440), so the observation cannot explain its own
  forage number.
- The apiary weather views never include the heat-dome temperature uplift
  (stage 4, N4).
- **The official 7-day forecast is not regime-aware.** `get_weather_forecast`
  calls `forecastWeatherWithConfidence` without climate options
  (`src/farmbench/tools/registry/observe.ts`, lines 552-560), so
  `forecastWeather` falls back to `dailyWeather(seed, targetDay)` with the
  default `normal` regime (`src/farmbench/engine/weather.ts`, lines 604-656).
  In a drought or heat regime the forecast looks like a normal year, and an
  active heat dome is invisible in it. (Medium, M9)
- Unlike the older report, no apiary-facing "dearth" alert exists; dearth is
  only a tick-side health effect and a `forageDearthTicks` counter in
  `get_apiary_quality`/`manage_bees inspect`.

## Verdict

**Exposed for the raw signals, only partly exposed for apiary-specific risk.**
Regime, heat-dome outlook, field heat days and apiary forage all have tools;
the apiary's own drought number is not the one settlement uses, and heat at
bloom has no apiary read at all.
