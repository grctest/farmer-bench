# Stage 3 — Realized rain versus anchor

**Verdict: PARTIALLY FUNCTIONAL — two readouts disagree; one is correct.**

- **Weather view is wrong (source-verified):** `src/farmbench/engine/observe-views.ts:1472-1475` calls `amesPrecipitationAnchorGapForSeason(todayWeather.precipMm, clock.day)`. The helper (`src/farmbench/engine/calibrated-weather.ts:54-67`) prorates the 959 mm Ames annual anchor by `day/365` and subtracts a **single day's** rain. On day 200 an ordinary 8 mm day reads ≈ −517 mm, so the agent sees a permanent, spurious drought signal.
- **Field view is correct (source-verified):** `observe-views.ts:1838-1844` passes `(field.seasonPrecipMm ?? 0)` to the same helper. That accumulator is real: `src/farmbench/engine/weather.ts#nextFieldRainAccumulator` (`:103-119`) adds each day's field precipitation, and `src/farmbench/engine/agronomy.ts:1060-1062` writes it on the night phase.
- So `get_field_status` does expose a usable cumulative gap, but `buildObservation`'s weather block (used by general observation/alerts) does not. The two `amesAnchorGapMm` fields have identical names and different semantics — a high-risk trap for an agent.
- `amesPrecipitationAnchorGapMm()` (`calibrated-weather.ts:39-41`, 959 minus the live-normal total) is a **dead constant helper** — no production caller found in `src/`. There is no tool that reports realized mm, expected mm and signed gap side by side.

**Fix:** make the weather view use a season-to-date accumulator (carry it from field settlement), rename the two readouts (`dailyAnchorGapMm` vs `seasonAnchorGapMm`), and publish a `get_weather_regime_status` tool.

Design intent: `lat.md/weather.md#Daily weather` (Ames anchor); `lat.md/design-decisions.md#Evidence over claims`.
