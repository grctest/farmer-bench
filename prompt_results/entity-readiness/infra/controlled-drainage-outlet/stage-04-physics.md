# Stage 4 - Physics

**Verdict: Partially functional.** Retention changes soil water, but the mm/day
authority computes it at age zero regardless of the real set day.

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Retention curve | 0.35 at age 0 rising to 0.6 at age 25+ (`min(0.6, 0.35 + min(age,30)/100)`) - `src/farmbench/engine/water-operations.ts:703-716` (source-verified) |
| Applied to soil-water flux | `controlledDrainageRetention(field.drainage, clock.day)` passed as `drainageRetentionFactor` to `tileDrainageForSoilWater` and `updateSoilWithFlux` - `src/farmbench/engine/agronomy-field-weather.ts:307-327` (source-verified) |
| Applied to effective coefficient | `outletControlFactor(field)` calls `controlledDrainageRetention(field, currentDay ?? field.outletSetDay ?? 0)` - `src/farmbench/engine/tile-drainage.ts:8-18,185-203` (source-verified) |
| **Inconsistency** | `effectiveDrainageCoefficientMmPerDay` calls `outletControlFactor(field)` with no day, so age is always 0 and retention is always 0.35 - `tile-drainage.ts:193` (source-verified) |
| Observation | `retentionPct` uses `clock.day` (age-aware) - `observe-views.ts:562` (source-verified) |
| Trafficability reopen | `tileReopensField` uses the effective coefficient - `agronomy.ts:1402-1411` (source-verified) |

## Trace

Two consumers compute the same retention differently: the soil-water flux and the
status view use the real day (0.35..0.6), while `effectiveDrainageCoefficientMmPerDay`
and the blowout helper use the set day as "now" (always 0.35). The age term in the
coefficient path is dead. See FD-01.
