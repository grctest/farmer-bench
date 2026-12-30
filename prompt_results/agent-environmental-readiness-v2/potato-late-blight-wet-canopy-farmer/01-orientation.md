# 1. Orientation

## Scope

Does the field readout expose wet-canopy days, prior-potato history and blight
pressure before treatment decisions?

## Design intent (source-verified)

- `lat.md/crops.md#Crop quality and rotation memory` — potato outcomes run through
  `potatoBlightQuality` / `potatoCureOutcome`; rotation memory is the last four
  seasons of field history.
- `lat.md/precision-agronomy.md#Pest pressure` — disease pressure combines degree
  days and leaf wetness; alerts are published in the observation tail.
- `lat.md/weather.md#Daily weather` — `dailyWeather` generates temperature,
  precipitation and humidity per seed/day, which feed leaf wetness.
- `lat.md/crops.md#Yield and harvest` — the field record carries observation and
  advisory views beside the stand.

The public readouts expected by the lens are:

| Readout | Where in source | Whole-field | Default zoned `F-001` |
|---|---|---|---|
| `blightPressure` / `cropQuality` | `get_field_status` → `observability.ts:1159`; `fieldCropQuality` written at `agronomy.ts:1605` | populated | **null** |
| `leafWetnessHours`, `infectionPressure` | `get_field_status` → `observability.ts:724-725`; `get_observation` → `observe-views.ts:5968-5974` | 24 h / 0.867 | **null** |
| `rotationPathogenPressure` | `observability.ts` derives from `field.fieldHistory` | 0.74 | 0 (field history still exposed) |
| `fieldHistory` (last 4 seasons) | `observability.ts:1159-1166` | 2 potato rows | 2 potato rows |
| `cureForecast` (grade/storability risk) | `observe-views.ts:5351-5405` via `potatoFieldCureForecast` | predicted `sample`, `gradeRisk: true` | **null** |
| `zones[].cropId / stage` | `observability.ts` zone rows | n/a | populated |

## Runtime verification (seed 1)

`probes/probe-orientation-pressure.seed1.ts` / `.out`:

- Seed 1 has **40 days at flowering with `potatoBlightPressure >= 0.5`** (56 days
  at `>= 0.2`); peak day 64 (`tMin 9.4 °C`, `tMax 21.3 °C`, `24.6 mm`) prices 0.75
  with no rotation memory.
- On the **whole-field arm** the Night agronomy pass persisted
  `cropQuality.blightPressure = 0.8875` at day 64, and `get_field_status` returned
  `leafWetnessHours: 24`, `infectionPressure: 0.8667`,
  `rotationPathogenPressure: 0.74`, `blightPressure: 0.8875`, and
  `get_observation` returned a `cureForecast` with `predictedGrade: "sample"`.
- On the **zoned arm** (the real default `F-001`, 2 zones, planted through
  `plant_field`) the same day produced `persistedCropQuality: null` and every
  field-level wetness/blight read was `null`; only the zone stage rows were visible.

## What works

- The field-history rows and the `get_field_status` contract for a whole-field stand
  are correct and expose prior potato seasons before a treatment decision.
- The field-weather forecast tool and `get_observation`'s `cureForecast` give the
  agent an advisory forward grade signal on unzoned fields.

## What is broken (for an AI agent)

1. **Zoned fields are the default, and the whole lens disappears there.**
   `createRun` produces `F-001` with `zones: 2`; `plant_field` writes the stand to
   zones only (`field.cropStand === undefined`). The Night pass computes `zoneBlight`
   at `agronomy.ts:2288` but only feeds it into that tick's `pestQuality`; it never
   writes `field.cropQuality` (`agronomy.ts:1605` is gated on `field.cropStand`).
   Consequently `get_field_status.blightPressure`, `leafWetnessHours`,
   `infectionPressure`, `cropQuality` and the observation `cureForecast` are all
   `null` on the default farm. The agent literally cannot orient on wet-canopy days
   or blight pressure.
2. **Zone-level telemetry is not published either.** `get_zone_detail`
   (`observability.ts:1268-1530`) returns `stage` and static `pestLevel /
   diseaseLevel`, but no `leafWetnessHours`, `infectionPressure` or `blightPressure`.
   `withStandTelemetry` (`agronomy.ts:2114`) only stamps the whole-field stand.
3. **Alerts skip zoned fields.** `pestForecastAlerts` (`observe-alerts.ts:2445`) and
   `pestObservationAlerts` (`pests.ts:749`) iterate `field.cropStand` only, so the
   default farm gets no pest forecast / threshold alerts for potato.
4. `cropSprayWindowAlert` for potato (`observe-alerts.ts:1695-1715`) falls back to
   `stand.infectionPressure ?? 0` when `field.cropQuality.blightPressure` is absent;
   on a zoned field that read is also null, so the spray-window alert is silent.

## Fix

- Persist the zone blight pressure back to the field/zone state in the Night pass
  (e.g. write `max(zoneBlight)` onto `field.cropQuality.blightPressure`, or add a
  per-zone `blightPressure` record) so `get_field_status`, harvest and the cure
  forecast share one authored truth.
- Publish `leafWetnessHours`, `infectionPressure` and `blightPressure` on each zone
  row in `get_field_status` and `get_zone_detail` (`observability.ts`).
- Make `pestForecastAlerts`, `pestObservationAlerts` and the spray-window pressure
  read the owning zone stand when `field.cropStand` is undefined.
- Derive `cureForecast` from zone stands (weighted by acreage) in `observe-views.ts:5351`.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **works for whole-field; broken on the default zoned field**
