# Stage 3 — Leaf wetness

`leafWetnessHours` is a real, validated pure function, but nothing in the running season accumulates canopy wetness from weather. Both callers use the neutral-humidity default, and no wetness-hours state is persisted on a field or stand.

## What works

- `leafWetnessHours` (`src/farmbench/engine/pests.ts:228-253`) validates precipitation, temperatures, and optional humidity, then computes `rainHours = min(24, precipMm * 2.5)`, `humidity = (humidityPct ?? 65)/100`, `dewHours = min(10, max(0, 12 − tMinC) * humidity * 1.5)`, and returns `max(rainHours, dewHours)` clamped to 0–24 (`:248-252`). Rain wets the canopy for most of a wet day; clear humid nights add dew. This is a genuine, monotone wetness model when humidity is supplied. [[lat.md/precision-agronomy#Precision agronomy#Pest pressure]]
- It is called from the scouting advisory path: `pestEpidemiologyAdvice` (`tools/registry/field-work.ts:1393-1455`) returns `leafWetnessHours` (`:1450`) alongside today's degree-days and treatment economics, and `scout_field` embeds the block in its result (`:526-539`, `:659`).
- A property test asserts more rain never lowers leaf wetness or disease pressure (`tests/property/engine/agronomy-environment-depth.test.ts:102-137`).

## What is broken or missing for an AI agent

- **Both production calls omit humidity.** `pestEpidemiologyAdvice` (`field-work.ts:1423-1427`) and `pestDailyGrowth` (`pests.ts:454-458`) pass only `precipMm`, `tMinC`, `tMaxC`. Dew hours therefore always use 0.65 humidity, so a humid-but-dry night can never produce more dew than the neutral baseline. The property test also omits humidity, so this gap is untested.
- **Rain dominates and the generator is light.** `rainHours = 2.5 * precipMm`; the wetness term in `diseaseInfectionPressure` only starts contributing above `0.5 * threshold` (`pests.ts:284-288`), i.e. above 6 h for gray leaf spot (≈2.4 mm of rain) and saturates at 12 h (≈4.8 mm). Production rain comes from `dailyWeather` (`weather.ts:103-148`) at ~(monthly normal/days)*intensity — typically single-digit mm — so dew is the main path to high wetness on dry days, and dew is pinned to neutral RH.
- **No accumulated wetness state exists.** There is no `leafWetnessHours`, `wetHoursLast48h`, or consecutive-wet-days field on `FieldState`/`CropStandState` (`state/field-state.ts`; search of `src/**` finds `leafWetnessHours` only as the helper name and the advisory output key). The simulation never stores yesterday's wetness, so multi-day infection windows cannot form.
- **`pestDailyGrowth` is itself dead.** It is defined at `pests.ts:427-472` and has no caller in `src/` or `tests/`. Its internal wetness computation (`:448-463`) therefore never runs.
- **Wetness is advisory, not causal.** Even in `scout_field`, `leafWetness` is only copied to the result (`field-work.ts:1450`); the `pressure` fed to `pestTreatmentDecision` is `1 − quality` from `fieldPestQuality` (`:1434`, quality from `:496`), which is hash-based. The reported wetness number never changes the decision the agent sees.

## How to fix

- Pass `humidityPct` from `weather.relativeHumidityPct` at `field-work.ts:1423-1427`; add a `humidityPct` parameter to `pestDailyGrowth` and call it from the agronomy tick with `localWeather.relativeHumidityPct`.
- Add a bounded per-field `leafWetnessHoursToday` / `wetHoursRolling48h` seam written in the night agronomy pass from `leafWetnessHours({...localWeather, humidityPct: localWeather.relativeHumidityPct})`.
- Extend the property test to assert dew-hour monotonicity in `humidityPct` at fixed rain, and add a seeded integration test that a humid dry spell raises wetness hours above the neutral baseline.

## Evidence

Source-verified: `pests.ts:228-253,427-472`; `field-work.ts:1393-1455,1423-1427,1450,526-539,659`; `weather.ts:103-148`; `state/field-state.ts`; `tests/property/engine/agronomy-environment-depth.test.ts:102-137`. Runtime probe unavailable (environment EIO); see folder README.
