# 3. Cold index

How `coldStressIndex`, the wind-chill danger band and threshold are computed and
delivered.

**Status: works (source-verified and runtime-probed).**

## The computation

- `coldStressIndex(tempC, windMps)` (`src/farmbench/engine/livestock-depth.ts:290`)
  is the NWS wind-chill formula in Celsius, converting m/s to km/h. Below
  `CALM_WIND_MPS = 1.34` m/s (`livestock-depth.ts:259`) it returns the air
  temperature, so a calm cold day is never flagged as windy.
- `COLD_DANGER_WINDCHILL_C = -12` (`livestock-depth.ts:257`) is the danger
  threshold, applied by `stressIsDangerous(index, 'cold')` as `index <= -12`.
- Unlike heat, there is a single cold rule: the tick, the observation and the
  `get_herd_status` readout all call
  `stressIsDangerous(coldStressIndex(tMinC, windMs), 'cold')`
  (`src/farmbench/engine/livestock-tick.ts:241`,
  `src/farmbench/engine/observe-views.ts:6278`,
  `src/farmbench/tools/registry/foundation.ts:641`).

## How the live tick uses cold

`thermalReserveForHerd` (`src/farmbench/engine/livestock-tick.ts:217`) adds the
wind-chill leg on top of the air-temperature bands in `thermalBandsForDay`
(`tMinC <= -20` → +1.5 health, +0.03/365 mortality; `tMinC <= -15` → +0.5
health). When `coldDanger && windChillC < tMinC` it adds
`(tMinC - windChillC) * 0.05 * coldFactor` health penalty and
`min(0.01, addedPenalty * 0.0005)` mortality (`livestock-tick.ts:243`).
`shelterThermalRelief` (`src/farmbench/engine/livestock-ration.ts:1185`) sets the
cold factors: windbreak `0.6`, field shelter `0.35`, barn `0.1`, open ground
`1.0` with no relief.

At Night the tick then pushes a high-severity notice:

- `COLD_STRESS_DANGER` — `"<herd> wind chill <X> C (air <Y> C): shelter or
  windbreak cuts the night's cold load"` (`livestock-tick.ts:309`), enabling
  tool `manage_livestock` (`src/farmbench/engine/observe-alerts.ts:5635`).

## What works

- The wind-chill leg is live in the tick and drives real health/mortality
  changes and a real notice.
- The `coldDanger` flag is computed from the *current* day's `tMinC`/`windMs`,
  so a morning observation read gives the agent the same-day warning before the
  Night tick applies the load.
- Seed-1 census: **48 cold-danger days**, minimum wind chill **-19 °C** on day
  309. The minimum ambient temperature on a cold-danger day was -10.4 °C, i.e.
  the index genuinely fires on wind-chill days above the -12 °C air band.

## What is broken or missing

- **No pre-emptive cold forecast alert (Medium).** Heat has forecast-window
  alerts (layer / feedlot / broiler; see `05-delivery.md`); cold does not. The
  only herd-level cold signal other than the same-day `coldDanger` boolean is
  the `COLD_STRESS_DANGER` notice, which is emitted atomically with the Night
  tick that already applied the penalty. An agent that only reads alerts (not
  the herd block) learns about cold damage after it lands.
- The notice text says "shelter or windbreak cuts the night's cold load" but does
  not name a concrete tool call or `shelterKind` value; the enabling tool is
  `manage_livestock`, with no action hint (contrast the heat alerts, which say
  `manage_livestock action:shelter`).

## Fix

Add a cold-window forecast alert mirroring the layer heat-window alert (same
`forecastWeatherWithConfidence` seed authority, computed on `tMinC`/`windMs` via
`coldStressIndex`), and include an `action:shelter` hint in the notice. See
[findings-and-fixes.md](findings-and-fixes.md) F-4.
