# Stage 1 — Orientation (light and thermal-time inputs)

## What the agent needs

`get_field_status` and `get_climate` must expose latitude/day length, daily solar radiation, GDD progress and per-crop base/upper temperatures before planting is committed.

## What works

- `dailyWeather` (`src/farmbench/engine/weather.ts:322-390`) carries `solarMj`, `tMinC`, `tMaxC`, `et0Mm` and wind; `solarMjToday` is observed (`observe-views.ts:1620`). [source-verified]
- `dayLengthHours` (`src/farmbench/engine/agronomy.ts:640`) is real astronomy. [runtime-probed] solstice 15.07 h (day 172), 8.93 h (day 355) at 42°. [source-verified]
- Predicted flowering day is derived and published (`phenology.ts:23-50`, `observe-views.ts:2070-2072`). [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Crop development`, `lat.md/weather.md#Weather and climate#Daily weather`, `lat.md/tool-domains.md#Schema fallbacks`. [source-verified]

## What is broken or missing

- **S-06 (Medium-High):** `FieldObservation` (`observe.ts:713-824`) has `gddAccrued`, `gddTarget` (zones) and `solarMjToday`, but no day length, latitude, crop base/upper temperature, vernalization fraction or photoperiod factor. [source-verified] `get_planting_thermal_advice` exists only in `tools/input-schema-fallbacks.json` with no handler anywhere in `src/`; `get_climate` is registered (`advanced-systems.ts:1950`) but absent from the fallback JSON. [source-verified]
- **S-07 (Medium-High):** `AMES_ANCHOR.latitudeDeg = 42.03` (`calibrated-weather.ts:18`) is unused by day length; `agronomy.ts:181,719` always passes `DAYLIGHT_LATITUDE_DEG = 42`. [runtime-probed] day 172: 15.0654 h (42°) vs 15.0688 h (42.03°) — the anchor is decorative. [source-verified]
- **S-08 (Medium):** `observe-views.ts` copies `field.gddAccrued`, and `agronomy.ts` increments it even for bare fields; the stage driver is `stand.gddAccrued`. An agent pacing by published GDD reads field heat, not stand development. [source-verified]

## How to fix

Extend `FieldObservation` with `latitudeDeg`, `dayLengthHours`, `cropBaseTempC`, `cropUpperTempC`, `standGddAccrued` and `gddFraction`; register the advice tool (or remove the phantom); add `get_climate` to fallback JSON; pass the anchor latitude; publish `solarModifier` if S-01 is implemented.

## Renewal (current source)

Stage is mostly functional: `observe.ts:753-759` and `observe-views.ts:1455-1477` now publish `dayLengthHours`, `latitudeDeg` and `standGddAccrued`, closing S-06/S-08. Remaining: the fixed 42° latitude ignores `AMES_ANCHOR` (F4), and no light modifier is published because the solar helper is unwired (F1).
