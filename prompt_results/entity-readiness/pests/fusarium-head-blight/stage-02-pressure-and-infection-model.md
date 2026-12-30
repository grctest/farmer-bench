# Stage 2 — Pressure and infection model

## Scope

Verify `pestDegreeDaysForDay`, `leafWetnessHours` (rain `min(24, precip×2.5)`, dew `min(10, max(0,12−tMin)/100×humidity×1.5)`) and `diseaseInfectionPressure` (`thermal × wetness × canopy × (0.6 + 0.4×inoculum)`, default wet threshold 12) produce a seeded, bounded pressure for `fusarium_head_blight` on winter_wheat and barley.

## Verdict: Fully functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Daily degree-days | `pests.ts#pestDegreeDaysForDay` (line 882) | source-verified | pass — clamps tMin/tMax to `[base, upper]`, returns `max(0,(low+high)/2 − base)`; throws on non-finite / inverted band |
| Leaf-wetness hours | `pests.ts#leafWetnessHours` (line 910) | source-verified | pass — `rainHours = min(24, precipMm*2.5)`, `dewHours = min(10, max(0,12−tMin)*humidity*1.5)`, humidity default `NEUTRAL_RELATIVE_HUMIDITY_PCT`; bounded 0–24 |
| Infection pressure formula | `pests.ts#diseaseInfectionPressure` (line 1002) | source-verified | pass — `thermal = degreeDays/degreeDayThreshold` clamped 0–1; `wetness = clamp((hours − 0.5*threshold)/threshold, 0, 1)`; `canopy`, `inoculum` clamped; final `clamp(thermal*wetness*canopy*(0.6+0.4*inoculum),0,1)` |
| Fusarium threshold used | `PEST_PROFILES.fusarium_head_blight.leafWetnessThresholdHours = 15` | source-verified | pass — the "default wet threshold 12" is only the fallback; this profile supplies 15 |
| Live producer in agronomy tick | `crop-zones.ts#cropWeatherStress` (line 2000 → 2055–2090) | source-verified | pass — computes `leafWetnessHoursValue` from field weather and `infectionPressure` from the crop's disease profile and `stand.gddAccrued`; scales by 0.3 when a recent fungicide exists (`sprayControlRecently(...,'disease')`) |
| Persisted pressure | `agronomy.ts:1993–2014` → `crop-zones.ts#withStandTelemetry` (line 1948) | source-verified | pass — `infectionPressure` and `leafWetnessHours` are written onto `field.cropStand` when > 0 and are not zeroed by later ticks |
| Seeded / deterministic | `pestPressureComponents` hash in `agronomy.ts` (line 915) | source-verified | pass — seed/field/crop hash plus day, `daysPlanted`, and weather-derived `pestWeatherGrowthFactor`; no non-deterministic input |
| Bounded pressure | `pestPressureBasisPoints` / `pestAddBasisPoints` (`pests.ts:56–80`) | source-verified | pass — capped at `PEST_PRESSURE_CAP_BASIS_POINTS` (10,000) and `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS` (2,500) |
| Stage/canopy gating | `crop-zones.ts#CANOPY_SUSCEPTIBILITY_BY_STAGE` | source-verified | pass — `flowering:1`, `grain_fill:0.9`, `mature:0.45` |

## Operational trace

- **Public tool/action + schema:** the model is not directly callable; it is exposed via `scout_field` (`epidemiology.leafWetnessHours`, `todayDegreeDays`, `accumulatedDegreeDays`, `degreeDayShare`) and via `get_field_status`.
- **Registration / availability:** n/a (engine helper).
- **Handler / engine mutation:** `agronomy.ts` per-field tick calls `cropWeatherStress`, computes `infectionPressure` and feeds it into `fieldPestQuality` as the disease divisor `(1 + 0.5*infectionPressure)`, and persists it via `withStandTelemetry`; the zone loop repeats the calculation for zoned fields.
- **Scheduler / Night caller:** `runTick` → agronomy system (phase loop) — the same helper is invoked on all four phases.
- **Persisted state / invariants:** `field.cropStand.infectionPressure` (0–1 in practice) and `leafWetnessHours` (0–24 in practice); **no explicit bounds invariant** (see finding F-07).
- **Observation / alert:** `crop:infection:<field>` alert when `infectionPressure >= 0.5` (`observe-alerts.ts:1659`); `pestForecastAlerts` publishes next-day pressure from `pestDegreeDayPressure`.
- **Ledger / NAV / scoring:** no direct posting; the effect is through `cumulativeQuality` → yield, and the harvest timing path (stage 6).
- **Exact source symbol:** `src/farmbench/engine/pests.ts#pestDegreeDaysForDay`, `#leafWetnessHours`, `#diseaseInfectionPressure`, `src/farmbench/engine/crop-zones.ts#cropWeatherStress`.
- **Evidence class:** `source-verified`.

## Source-derived arithmetic (not a runtime claim)

At a flowering stand with `gddAccrued = 400`, `leafWetnessHours = 15`, `canopy = 1`, `inoculum = 0`:
`thermal = 1`, `wetness = (15 − 7.5)/15 = 0.5`, pressure = `1 × 0.5 × 1 × 0.6 = 0.3`.
With `leafWetnessHours = 24`: `wetness = 1`, pressure = `0.6`.
This shows the formula cannot return > 1 and cannot exceed 0.6 without inoculum. The 0.6 base factor is why a single-season wheat field with no history rarely reaches the 0.7+ "sample" band at harvest.
