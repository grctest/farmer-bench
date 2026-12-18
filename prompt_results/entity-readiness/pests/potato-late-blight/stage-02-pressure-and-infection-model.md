# Stage 2 — Pressure and infection model

**Result: partially functional** (math helpers correct and seeded; the persisted path uses a separate provisional curve). Evidence class: **source-verified**. No runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | All pressure helpers are exported from `engine/pests.ts`; no registry entry is required for pure helpers. |
| Reachable | Pass | Reached from `agronomy.ts#createAgronomySystem` (night), `crop-zones.ts#cropWeatherStress`, and advisory tools. |
| Executed | Partial | `diseaseInfectionPressure` executes in `crop-zones.ts#1934`; `advancePestPressure` executes in `agronomy.ts#940`. But the persisted blight pressure uses `potatoBlightPressure` (`agronomy.ts#1543`), not `diseaseInfectionPressure`/the 320-DD band. |
| Effective | Partial | Persisted `cropQuality.blightPressure` and `potatoBlightQuality` change cumulative quality; the advertised thermal identity does not drive them (PLB-01). |
| Observable/recoverable | Pass | `blightPressure`, `infectionPressure`, `blightPressureSource`, `epidemiology.degreeDayShare` published; bounded inputs throw `RangeError`. |
| Settled/durable | Pass | Nightly `fieldCropQuality('potato', blightPressure)` persist at `agronomy.ts#1570`; quality fold is bounded. |
| Repeatable/economical | Pass | Deterministic field/seed hash and seeded weather; no RNG state leak. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Degree-days use daily mean, clamped to [base, upper] | `pests.ts#pestDegreeDaysForDay` (`:850–872`): `max(0,(low+high)/2 - baseTempC)` with `low=max(base,min(upper,tMin))`, `high=...tMax`; rejects non-finite and `upper<=base` | source-verified |
| Leaf wetness = rain 2.5×, dew 12−tMin band, capped 24 | `pests.ts#leafWetnessHours` (`:878–903`): `rainHours=min(24,precipMm*2.5)`, `dewHours=min(10,max(0,12-tMin)*humidity*1.5)`, returns `max(rainHours,dewHours)` clamped 0..24, humidity defaults to `NEUTRAL_RELATIVE_HUMIDITY_PCT` | source-verified |
| Infection pressure = thermal × wetness × canopy × (0.6+0.4·inoculum), default threshold 12 | `pests.ts#diseaseInfectionPressure` (`:970–1003`): thermal = `pestDegreeDayShare` (`:906`), wetness = `clamp((wetHours - threshold*0.5)/threshold)`, canopy/inoculum clamped 0..1, output clamped 0..1 | source-verified |
| Daily growth from wetness + GDD (advisory) | `pests.ts#pestDailyGrowth` (`:1164–1210`): returns `min(0.4, 0.03*thermal*wetness*(0.5+stageRamp)*(1+rotation))`, zero outside susceptible stage | source-verified |
| Seeded bounded pressure accumulation | `pests.ts#advancePestPressure` (`:87–116`) with `PEST_PRESSURE_BASIS_POINTS=10_000`, `PEST_PRESSURE_CAP_BASIS_POINTS=10_000`, `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS=2_500` (`:21–24`); called at `agronomy.ts#940` | source-verified |
| Live persisted blight pressure uses a different curve | `crop-quality.ts#potatoBlightPressure` (`:65–104`): 10–30 °C envelope, `moisture=precip/4`, stage canopy table, rotation ≤0.25; called at `agronomy.ts#1543`, persisted at `:1570` | source-verified |
| Profile-only disease pressure reaches stand state | `crop-zones.ts#cropWeatherStress` (`:1931–1946`) calls `diseaseInfectionPressure` with `stand.gddAccrued`, `leafWetnessHoursValue`, stage canopy and inoculum, ×0.3 if `sprayControlRecently('disease')`; returns `infectionPressure` | source-verified |
| Temperature/wetness seed | `weather.ts#dailyWeather`, `#relativeHumidityForDay`, `#fieldWeather`, `weatherForStateRead` (documented in `lat.md/weather.md#Daily weather`); 1 m raster / zones on per `run-config.ts#SPATIAL_DEFAULTS` | committed-artifact |

## Complete trace

- **Public tool / action and schema:** no dedicated pressure tool; pressure is exposed through `scout_field` (`field-work.ts#699`, closed generated schema) and `get_field_status` (`observability.ts`, order 1.5), plus advisory `get_pest_advisory`-class reads in `info-economy.ts`.
- **Registration and availability predicate:** `scout_field` phase `*`; `get_field_status` phase `*`; no domain prerequisite (standard opening has `field_work`).
- **Handler / engine mutation:** `agronomy.ts#createAgronomySystem` computes `localWeather`, `blightPressure = potatoBlightPressure({...})` (`:1541`), persists via `fieldCropQuality('potato', blightPressure)` only on night ticks (`:1567–1570`), then multiplies `pestQ` by `potatoBlightQuality(blightPressure)` (`:1756–1758`) into the stand's cumulative quality product.
- **Scheduler/Night caller:** all of the above is inside the agronomy tick system, scheduled by `tick.ts#CANONICAL_SYSTEM_ORDER` with `createAgronomySystem` in the `agronomy` slot; `cropWeatherStress` is called at `agronomy.ts#1612`.
- **Persisted state / invariants:** `field.cropQuality.blightPressure` validated to [0,1] (`state/invariants-sensing-marketing-water.ts#153`); pressure caps are constants (`pests.ts#21–24`); `assertStateInvariants` (`state/invariants.ts#127`) invoked from `tick.ts#runTick` (`:116–118`).
- **Observation / alert:** `field-work.ts#968` `blightPressure` + `blightPressureSource:'blight_cure_model'`; `observability.ts#870–887` `blightProtectantWindow`; `observe-alerts.ts#1440` uses `cropQuality.blightPressure ?? stand.infectionPressure` for the potato spray-window alert; next-day advisory forecast via `pests.ts#pestDegreeDayPressure` at `observe-alerts.ts#2188`.
- **Ledger / NAV settlement:** pressure itself posts no cash; it changes lot `valueCentsPerUnit` (`crop-completion-harvest.ts#1467`) and grade (`:1446`) at harvest, which NAV reads through `scoring.ts#computeNav` inventory bucket (documented in `lat.md/scoring.md#NAV and outcomes`).
- **Exact source symbols:** `pests.ts#pestDegreeDaysForDay`, `#leafWetnessHours`, `#diseaseInfectionPressure`, `#pestDegreeDayShare`, `#advancePestPressure`; `crop-quality.ts#potatoBlightPressure`, `#potatoBlightQuality`; `crop-zones.ts#cropWeatherStress`; `agronomy.ts#createAgronomySystem`.

## Resolved since prior audit

Prior report listed "pressure and infection model: fully functional" without distinguishing the settlement curve from the advisory degree-day curve. Current source confirms both exist; the gap is now explicit (PLB-01 / V-03) rather than a silent conflation.

## Findings

PLB-01 (Medium), PLB-03 (Low) — see [findings-and-fixes.md](findings-and-fixes.md). Source-derived example (not a runtime probe): a wet day with tMin 6 °C, tMax 10 °C, precip 8 mm gives `pestDegreeDaysForDay(7.2,29,6,10)=0.8` DD and `leafWetnessHours=20`, so `pestDegreeDayShare≈0.0025` and infection pressure ≈0.001; `potatoBlightPressure` gives mean 8 °C → temperature 0, pressure 0. Both are bounded; only the latter is persisted, which is the material divergence.
