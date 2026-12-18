# Stage 1 - Orientation

## What works (source-verified)

- `get_climate` publishes the active regime, bounded history, last update and
  the matching catalog definition
  (`src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`,
  `src/farmbench/engine/weather.ts#climateRegimeForYear`).
- `get_extreme_outlook` (`src/farmbench/tools/registry/events.ts#eventsToolEntries`)
  now returns, for `heat_dome`: `enabled`, `annualProbability`, `triggered`,
  `armedThisYear`, `triggerTempC`, `requiredHotDays`, `minDurationTicks`,
  `hotDayStreak`, `pollinationLossPerDayPct`, and the matching event's
  `impactBandMidpoint` / `tMaxUpliftC` when present (lines 131-168). This closes
  the old "armed vs building" blind spot: today's streak is readable.
- `get_events` returns the raw event list with stage, and `get_events_summary`
  returns objective stage/magnitude rows via
  `src/farmbench/engine/events-breadth.ts#summarizeEventBreadth`.
- `get_observation` publishes `weather.heatDome` with `armed`, `hotDayStreak`,
  `triggerTempC`, `requiredHotDays` and a `spikeProbabilityBand`
  (`src/farmbench/engine/observe-views.ts#projectWeatherView`, lines 2330-2340).
- `get_field_status` shows stage, GDD and heat-related stand telemetry through
  `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.

## Gaps for an agent

- **Declared-trigger branch is undiscoverable.** The handler reads
  `includeDeclaredTrigger` (`tools/registry/events.ts:112`), but no fallback key
  table declares it and the tool description never names it. A native caller
  reading the provider schema cannot request `declaredTrigger`, `triggerBasis`,
  `aspirational` or `liveBand` (new finding N4).
- **`pollinationLossPerDayPct` is a fraction, not a percent.** It is fed
  `extremeSeverityMidpoint(...)` = 0.075 under a `Pct` name
  (`tools/registry/events.ts:156`), while `spikeProbabilityBand.probabilityPct`
  is a true percent (5). A reader can mis-scale the dome band by 100 (N7).
- **Armed readout uses a different pack fallback than the trigger.**
  `projectWeatherView` passes `state.climate?.enabledExtremePack ?? []`
  (observe-views.ts:2264-2268) while the trigger and `get_extreme_outlook` fall
  back to `runConfig` then `DEFAULT_ENABLED_EXTREME_PACK`
  (events.ts:767-770; registry/events.ts:118-121). Before the first climate
  advance the observation can say `armed: false` while the trigger is armed
  (N10).
- **The active dome's heat is not on the observation.** `todayWeather` is read
  without `events`/`tick` (observe-views.ts:4501-4506), so the dome's +5-9 C
  uplift, which agronomy settlement does apply, is absent from the reported
  `tMaxC` (N2).
- The July-only band and whether live enforcement is on are still not disclosed
  in the readout (old L3).

## Verdict

**Exposed and functional for orientation**; the declared-trigger branch and two
published labels are not trustworthy. No runtime probe was run.
