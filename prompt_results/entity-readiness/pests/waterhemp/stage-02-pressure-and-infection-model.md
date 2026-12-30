# 2. Pressure and infection model

## Scope

Verify the GDD, leaf-wetness and infection-pressure helpers, and that `waterhemp` gets a seeded, bounded pressure on corn, corn_early and soybean.

## Evidence matrix

| Check | Source symbol | Evidence | Result |
|---|---|---|---|
| Daily GDD with 10/35 band | `pests.ts#pestDegreeDaysForDay` | source-verified | clamps tMin/tMax to [base, upper], returns `max(0, (low+high)/2 - base)` |
| Leaf wetness formula | `pests.ts#leafWetnessHours` | source-verified | rain `min(24, precip*2.5)`; dew `min(10, max(0,12-tMin)*(humidityPct/100)*1.5)`; returns `max(rain, dew)` clamped 24 |
| Infection pressure | `pests.ts#diseaseInfectionPressure` | source-verified | `thermal * wetness * canopy * (0.6 + 0.4*inoculum)`, default threshold 12; throws `TypeError` for non-disease, so waterhemp never enters |
| Seeded bounded live pressure | `agronomy.ts#pestPressureComponents` + `pests.ts#advancePestPressure` | source-verified | baseline `{0.1,0.08,0.05}` + seeded growth; accrual capped at `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS` (2,500 bp), total at `PEST_PRESSURE_CAP_BASIS_POINTS` (10,000 bp) |
| Waterhemp live value | `pests.ts#pestPressureComponents` (via `advancePestPressure`) | source-verified | weed growth `min(0.5, 0.02 + (hash%10)/1000 + day/365*0.05 + daysPlanted*0.002)`; only the weed guild returned for a weed profile; scaled by `pestDegreeDayShare(profile, gddAccrued)` when GDD is supplied |
| 10/35 thermal band in live pressure | `agronomy.ts#pestPressureComponents` | source-verified | weed growth ignores `pestWeatherGrowthFactor`/band; 10/35 band is advisory-only (documented V-03) |
| Bounded arithmetic | `pests.ts#pestAccrualBasisPoints` / `#pestPressureBasisPoints` | source-verified | non-finite → 0; clamped 0..1 |

## Trace

- **Exposed:** internal engine helpers; `scout_field` exposes `weeds` plus degree-day share.
- **Reachable:** daily Agronomy slot calls `pestPressureComponents` (line ~1688) for every planted field.
- **Executed:** `advancePestPressure` is the live accumulator (called with `pressureOverride` or the seeded baseline); `pestDegreeDaysForDay`/`leafWetnessHours` run in advisory scouting and observation.
- **Effective:** live `fieldPestQuality` consumes the seeded, bounded pressure; band temperature has no settlement effect.
- **Observable:** `scout_field` returns noised weeds/insects/disease; `pestObservationAlerts` reads persisted pressure within a 7-day window.

## Status

- Evidence class: `source-verified`
- Outcome: **partially wired** — seeded bounded live pressure exists; 10/35 °C band is advisory-only
- Related finding: F-07
