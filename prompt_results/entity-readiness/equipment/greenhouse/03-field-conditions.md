# 3. Best and worst conditions

Best: warm, moderate humidity (≤ 78 %), ventilated, low degree-hours, low
disease factor. Worst: humid, closed, heat mode with a high setpoint, a
faulted controller, or an untreated pest count.

## Evidence matrix

| Mechanic | Source symbol | Evidence | Result |
|---|---|---|---|
| Humidity drift | `greenhouse-climate.ts:512-528` `advanceGreenhouseNight` | `humidity = clamp(h + (target−h)·0.25 + (outsideRH−h)·exchange + (fault?6:0), 30, 98)`; `exchange` 0.35 vent / 0.12 otherwise | pass |
| Humidity → disease | `greenhouseDiseaseFactor` (`:228`) | above `MOLD_HUMIDITY_THRESHOLD = 78`: `1 + min(1,(h−78)/20) − min(0.5, releases×0.15)`, floor 1 | pass |
| Weather blend | `greenhouseDiseaseFactorForDay` (`:247`) | blends stored humidity with `dailyWeather` RH at 0.35 vent / 0.12 otherwise | pass |
| Settlement factor | `greenhouseSettlementDiseaseFactor` (`:274`) | adds `heatingLoad × degreeHours/600 × 0.25`, max 1 | pass |
| Reaches crop quality | `agronomy.ts:1778-1791` whole-field `fieldPestQuality` arg 14 | `withDisease` divides daily quality by factor; cumulative quality drives `biologicalYield` | pass (whole-field) |
| Reaches zoned settlement | `agronomy.ts:2276` passes literal `1` | **gap F-01** | fail |
| Nightly call live | `labor-system.ts:576` in `runNightDomainPasses`, reached by owner-only path (`:665`) and hired labour (`:1211`) | pass |
| Observation publishes setpoints/pressure/next tool | `observe.ts:6117-6143` | setpointC, targetHumidityPct, humidityPct, mode, degreeHours, stickyCount, beneficialReleases, diseaseFactor, enablingTool | pass (but F-10 uses the bare helper) |
| Fault visibility | `greenhouseAlerts` (`:806`), status `nextTool = manage_greenhouse action=service` | pass |
| Can the worst case kill the crop? | `agronomy.ts:1908,2171` frost gate uses `frostBufferC` only | **gap F-04**: a heater fault cannot add frost exposure | fail |

## Source-derived worst-case arithmetic

- Heat mode at setpoint 30 °C, outside mean 0 °C → `energyFactor` capped at 2
  → `CLIMATE_ENERGY_CENTS.heat × 2 = 4,800 c/night`.
- `degreeHours` is `max(0, inside − 10)` and is reset each night → a single
  night ≤ 30, so `degreeHours/600 ≤ 0.05`.
- `scoutGreenhouse` pressure uses the same ratio, so sticky counts are a near
  constant random 0–22 draw, not a pressure signal (**F-02**).

## Result

**Partially functional** (source-verified).
