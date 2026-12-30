# 03 — GDD accumulation

## Scope

Does each day add heat units from the actual daily temperature, with the right base and upper cutoff, rather than a flat calendar advance?

## What works

- `phenology.ts#gddForDay(baseTempC, tMinC, tMaxC, upperTempC, growingSeasonShiftDays)` computes the standard capped heat sum per day:

  `thermal = max(0, (min(tMaxC, upperTempC) + max(tMinC, baseTempC)) / 2 - baseTempC)`

  and returns `thermal * max(0, 1 + growingSeasonShiftDays / 100)`. It validates the base/upper ordering and finite temperatures.
- The live tick feeds it the **field-local** weather (`localWeather.tMinC/tMaxC` from `weather.ts#fieldWeather`, not a monthly normal) and the stand's catalog `baseTempC`/`upperTempC` (`agronomy.ts#createAgronomySystem`; `quarterlyCropGdd`).
- GDD is genuinely weather-driven: `quarterlyCropGdd` is called once per tick (4 per day), each tick contributing `gddForDay(...)/4`, and the value is 0 on an active `frost` event tick. It is not a flat calendar advance.
- The climate regime's `growingSeasonShiftDays` reaches thermal time through the same `gddForDay` argument (bounded ±1% GDD per shifted day) — `lat.md/weather.md` (Climate regimes) and `agronomy.ts#quarterlyCropGdd`.
- `solarGddModifier(solarMj, baselineSolarMj, sensitivity)` is now live for the whole-field long-day path: `agronomy.ts` passes `{ seed, solarMj: weather.solarMj }` for `photoperiodResponseClassForStand(stand) === 'long_day'`; `cropSolarForDay` reads the realized `solarMj` and scales by `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` (long_day 0.15, day_neutral 0.10), clamped to ±25% of the sensitivity.

## What is broken or missing for an agent

1. **Solar GDD scaling is unreachable for every crop except whole-field winter wheat.**
   - `agronomy.ts` (~1408–1420) passes the solar input only when the stand's response class is `long_day`. Every other crop (`day_neutral`) runs `quarterlyCropGdd` with `solar: undefined`, so `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS.day_neutral = 0.1` has **no live caller**. The documented claim that "realized solar scales thermal time independently of those gates" (`lat.md/crops.md`, Crop development) is not true for day-neutral crops.
   - The zoned path (`crop-zones.ts#advanceZoneTick`, called by `advanceAllZones` with `gddScale: 0.25`) never passes a solar input at all, so a **zoned** winter-wheat stand (the only light-sensitive crop, and the only way to plant the opening 20-acre zones) gets no solar scaling either.
2. **The realized solar series is seasonally mis-phased.** `weather.ts#clearSkySolarMj` is `8 + 12 * sin((day / 365) * π)` — a sine treating run day 0 as the winter solstice. The crop year starts on March 1 (`core/calendar.ts#CROP_YEAR_MONTHS = [3..2]`), so the envelope peaks at run day ≈183 (Aug 31) instead of the real June solstice (run day ≈112): `dailyWeather('1', 185).solarMj = 20.9` on Sep 1 and `dailyWeather('1', 296).solarMj = 15.8` on Dec 21 (an impossible 15.8 MJ/m²/day at 42°N in late December). Because `solarGddModifier` multiplies GDD by up to ±15% per class, this mis-phase directly perturbs the thermal-time pace.
3. **Only the whole-field path sets `allowCeiling`** for the photoperiod factor (`agronomy.ts#quarterlyCropGdd` passes `allowCeiling: solar !== undefined`). Because the zoned path never passes a solar input, the ceiling is also never lifted there (see [05-photoperiod.md](05-photoperiod.md)). The two gates are coupled by accident, not by design.
4. **`field.gddAccrued` and the stand's `gddAccrued` diverge for zoned stands.** `agronomy.ts` advances `field.gddAccrued` with the whole-field `cropGdd`, falling back to `max(0, fieldAirTemp - 10) / 4` when there is no whole-field stand (parameter `baseTempC = 10` at `agronomy.ts:1283`). A zone stand accumulates its own GDD in `crop-zones.ts` with the crop's base (0 for winter wheat). `get_observation` field rows publish `gddAccrued: field.gddAccrued`, so a zoned wheat field reads a different (default-base-10) number from the stand's; `get_field_status` publishes `standGddAccrued` from the stand only inside the crop block.

## Evidence

- `gddForDay` + `quarterlyCropGdd` deterministic evaluation (seed 1): from day 185 to 365 the whole-field long-day path accrues ≈ 1,404 GDD (solar+photoperiod, chilling already satisfied) vs a 1,650 target; light-blind (no photoperiod) ≈ 1,404 for the same window — i.e. the response is real but the window is too short.
- Live probe: `get_field_status` at day 365 reports the stand's `gddAccrued` (see [07-profit.md](07-profit.md)).
- Source: `src/farmbench/engine/phenology.ts#gddForDay`, `#solarGddModifier`, `#effectiveGddForDay`; `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`, `#cropSolarForDay`, `#SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS`; `src/farmbench/engine/crop-zones.ts#advanceZoneTick`; `src/farmbench/engine/weather.ts#clearSkySolarMj`, `#dailyWeather`.
- Docs: `lat.md/crops.md` (Crop development), `lat.md/weather.md` (Daily weather; Climate regimes).

## Fix

- Pass the realized solar input for every stand in `agronomy.ts` (not only `long_day`), so `day_neutral`'s 0.1 sensitivity is exercised.
- Thread `solarMj` into `advanceAllZones`/`advanceZoneTick` and apply `solarGddModifier` there.
- Align `clearSkySolarMj` to the crop-year calendar by converting the run day with `janDayOfYearFromRunDay` (or basing the envelope on `daylightHoursForRunDay`).
- Surface a zone-level `gddAccrued` in the observation field slice.
