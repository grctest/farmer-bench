# Stage 3 — Flight gating

Are `forageIndex` and the min/max/optimal temperature bands plus rain and wind suppression actually distinguishing flyable from non-flyable days?

## What works

- **The bands are real, ordered and calibrated.** `FORAGE_MIN_BLOOM_TEMP_C = 12`, `FORAGE_OPTIMAL_MAX_TEMP_C = 32`, `FORAGE_MAX_BLOOM_TEMP_C = 35` (`src/farmbench/engine/apiary-quality.ts`), with 12 < 32 < 35. Temperature scores 1 in the optimal band (18–32 C), 0.65 in the marginal band, and 0.2 outside 12–35 C (`#forageIndex`).
- **Rain suppresses.** Driving rain while blooming returns 0 outright (`blooming && precipMm > 5`), and otherwise `rainScore = max(0, 1 - precip/5)`.
- **Wind suppresses.** `windScore = 1` up to 4 m/s then `max(0.2, 1 - (wind-4)*0.12)`.
- **Frost, smoke and drought add penalties** (`tMin < 2` → 0.7, `smokeForageFactor`, drought desiccation).
- **Inputs are validated** (`RangeError` on non-finite weather).

## What is broken or missing for an AI agent

- **Out-of-band temperature floors at 0.2, not 0.** Unlike driving rain, extreme heat or cold never fully grounds foragers; the index stays at 0.2, so a frozen or scorching day still yields some nectar. (Low.)
- **Two temperature models for the same concept.** `forageIndex` scores on `tMaxC` (with a `tMinC` frost penalty), while `forageWeatherFactor` (`src/farmbench/engine/bees.ts#forageWeatherFactor`) uses the mean of `tMin`/`tMax` with a different curve (`0.25 + 0.75*clamp((mean-5)/20)`). The same day can be "good" under one and "poor" under the other. (Low.)
- **Stale sync comment.** The comment above the optimal constant says it "must stay below FORAGE_MAX_BLOOM_TEMP_C (38 C)", but the constant is 35; the lower optimal bound (18) is hardcoded rather than a named constant. (Low.)

## Key references

- `lat.md/weather.md#Work windows`, `lat.md/catalog-domains.md`
- `src/farmbench/engine/apiary-quality.ts#forageIndex`, `#FORAGE_MIN_BLOOM_TEMP_C`, `#FORAGE_MAX_BLOOM_TEMP_C`, `#FORAGE_OPTIMAL_MAX_TEMP_C`
- `src/farmbench/engine/bees.ts#forageWeatherFactor`
