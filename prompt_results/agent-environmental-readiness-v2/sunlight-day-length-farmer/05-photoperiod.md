# 05 — Photoperiod

## Scope

Does day length actually accelerate or delay flowering stage transitions for sensitive crops?

## What works

- `phenology.ts#photoperiodFactor(dayLengthHours, criticalDayLengthHours, sensitivity)` returns `clamp(dayLengthHours / criticalDayLengthHours, 0, 1 + sensitivity)`. It is applied through `effectiveGddForDay` and therefore scales the daily thermal time before `stageForGdd` labels a stage.
- Winter wheat is the single light-sensitive (`long_day`) crop: `photoperiodResponseClassForStand` returns `long_day` when `vernalizationIncluded` is true (winter wheat), otherwise `day_neutral`. Constants: critical 12 h, sensitivity 0.5 (`chill-photoperiod.ts#WINTER_WHEAT_CRITICAL_DAY_HOURS`, `#WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY`).
- The effect is real and testable: `quarterlyCropGdd(wheat, ..., day 172)` exceeds `quarterlyCropGdd(wheat, ..., day 355)` in the pinned unit test (`tests/unit/engine/enh-weather-calibration.test.ts`, "light-sensitive maturity (S-01)"); the day-neutral counterfactual is light-blind.
- The observation exposes `photoperiodFactor` on `get_field_status` (see [01-orientation.md](01-orientation.md)).

## What is broken or missing for an agent

1. **The day-length input to the photoperiod factor is two months out of phase with the crop calendar.**
   `chill-photoperiod.ts#dayLengthHours(dayOfYear, latitudeDeg)` is a January-based day-of-year formula (`declination = -0.4093·cos(2π/365·(doy+10))`, summer solstice at doy ≈ 172). Every live caller passes the March-based **run day** (`clock.day`) instead of converting with `core/calendar.ts#janDayOfYearFromRunDay`:
   - `agronomy.ts#quarterlyCropGdd` line ~1243: `dayLengthHours(day, DAYLIGHT_LATITUDE_DEG)`
   - `crop-zones.ts#advanceZoneTick` (same call)
   - `observe-views.ts` lines ~5021 and ~5111 (the published `dayLengthHours` / `photoperiodFactor`)

   Measured on seed 1 (runtime probe + deterministic evaluation):

   | run day | calendar | phenology `dayLengthHours` | calendar `daylightHoursForRunDay` | photoperiod factor (phenology) | factor (true) |
   |---|---|---|---|---|---|
   | 1 | 3/1 | 9.00 | 10.99 | 0.750 | 0.916 |
   | 112 | 6/20 | 13.45 | 15.06 | 1.121 | 1.255 |
   | 172 | 8/19 | 15.07 | 13.53 | 1.256 | 1.127 |
   | 185 | 9/1 | 14.99 | 12.93 | 1.249 | 1.078 |
   | 244 | 10/30 | 12.95 | 10.17 | 1.079 | 0.848 |
   | 296 | 12/21 | 10.48 | 8.94 | 0.873 | 0.745 |
   | 365 | 2/28 | 8.98 | 10.95 | 0.749 | 0.912 |

   The "long day" acceleration therefore peaks around Aug 19 and still accelerates on Oct 30 when the real day length has fallen below 12 h. On Mar 1 it slows development (0.75) when the real day length is already 11 h (0.92). This is exactly backwards for a winter cereal.
2. **Zoned stands can never be accelerated by day length.** `crop-zones.ts#advanceZoneTick` calls `effectiveGddForDay` with a photoperiod input that omits `allowCeiling`, and `effectiveGddForDay` clamps the factor to `1` when `allowCeiling !== true`. The whole-field path sets `allowCeiling: solar !== undefined` (`agronomy.ts` ~1246) so it can reach 1.5. Because opening fields are zoned and the natural plant path is `plant_field { zoneIds }`, the light response for the only light-sensitive crop is a *slow-down only* in the live path.
3. **`photoperiodFactor` is published for day-neutral crops with winter-wheat constants.** `observe-views.ts` (~5111) computes `photoperiodFactor(dayLengthHours(clock.day, ...), WINTER_WHEAT_CRITICAL_DAY_HOURS, WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY)` unconditionally under the crop block — a corn stand reports the winter-wheat factor.
4. No tool exposes the crop's photoperiod response class or critical day length: `get_crop_guide` returns `gdd` and `vernalizationIncluded` but no response class, critical hours or sensitivity.

## Evidence

- Runtime probe: day 1 `dayLengthHours = 8.996` vs `capacity.daylightHours = 10.995`; day 185 `dayLengthHours = 14.986` vs `capacity.daylightHours = 12.935`; `get_field_status.photoperiodFactor` on a winter-wheat stand = the phenology (mis-phased) factor.
- Deterministic evaluation: see table above; `daylightHoursForRunDay` is already the calendar-correct code used by `observe-alerts.ts` and `scheduler/capacity.ts`.
- Tests: `tests/unit/engine/enh-weather-calibration.test.ts` pins the light-sensitive response and the counterfactual but treats `dayLengthHours(172, 42.03)` as June 21 — i.e. the test fixes the January-based semantics that the live callers violate.
- Source: `src/farmbench/engine/chill-photoperiod.ts#dayLengthHours`, `src/farmbench/engine/phenology.ts#photoperiodFactor`, `#effectiveGddForDay`, `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`, `#photoperiodResponseClassForStand`, `src/farmbench/engine/crop-zones.ts#advanceZoneTick`, `src/farmbench/engine/observe-views.ts`.
- Docs: `lat.md/crops.md` (Crop development), `lat.md/weather.md` (Daily weather).

## Fix

- Convert the run day before calling `dayLengthHours`: `dayLengthHours(janDayOfYearFromRunDay(day), DAYLIGHT_LATITUDE_DEG)` (or simply call `core/calendar.ts#daylightHoursForRunDay(day)`) at the three live call sites (`agronomy.ts#quarterlyCropGdd`, `crop-zones.ts#advanceZoneTick`, `observe-views.ts`).
- Add `allowCeiling: true` to the zoned photoperiod input in `crop-zones.ts#advanceZoneTick`.
- Gate the published `photoperiodFactor` on the stand's response class and expose the response class / critical hours in `get_crop_guide`.
