# Findings and fixes — bee-foraging-weather farmer

Severity-ranked with exact file/symbol fixes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 3 |

## Medium

### M1 — Prompt-cited `pollinationForageWeather` is a dead helper

- **Where:** `src/farmbench/engine/agronomy.ts#pollinationForageWeather` (definition only; no caller in `src/`). The live path is `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`.
- **Problem:** The documented/testable pollination forage path is not the one the engine runs, so an agent or maintainer could validate the wrong function while the real path drifts.
- **Fix:** Either route `canonicalPollinationFactor` through `pollinationForageWeather` (so there is one authority), or delete `pollinationForageWeather` and update the docs/tests to cite `canonicalPollinationFactor`. Add a `lat.md` note on the single live path.

### M2 — Honey grade is not weather-driven

- **Where:** `src/farmbench/engine/apiary-quality.ts#honeyGrade` (inputs: residue, smoke, storage days, moisture) and `#honeyGradeFromHiveState`.
- **Problem:** Weather-depressed nectar reduces quantity only; a dearth-starved harvest can still grade A. Since grade drives the sale multiplier and book value, weather has no quality dimension.
- **Fix:** Feed dearth/forage history into `honeyGrade` (e.g. a dearth-days component lowering grade or moisture) or document explicitly that grade is weather-independent. If changed, update `honeyGradeFromHiveState` and the `scoring.ts` book-value test.

## Low

### L1 — Out-of-band temperature floors at 0.2 instead of 0

- **Where:** `src/farmbench/engine/apiary-quality.ts#forageIndex` (`tempScore` = 0.2 outside 12–35 C).
- **Problem:** Extreme heat/cold never grounds foragers, unlike driving rain.
- **Fix:** Return 0 (or a much smaller floor) outside the bloom band, or justify the floor in a comment and expose it as a named constant.

### L2 — Two temperature models for "forage weather"

- **Where:** `forageIndex` (tMax-based, `apiary-quality.ts`) vs `forageWeatherFactor` (mean-based, `bees.ts#forageWeatherFactor`).
- **Problem:** The same day can be scored differently by the colony loop and the pollination loop.
- **Fix:** Have `forageWeatherFactor` call the shared `forageIndex` temperature component (or vice versa), so one temperature curve governs both.

### L3 — Stale sync comment and hardcoded optimal bound

- **Where:** `src/farmbench/engine/apiary-quality.ts` comments above `FORAGE_OPTIMAL_MAX_TEMP_C` ("must stay below FORAGE_MAX_BLOOM_TEMP_C (38 C)") and the literal `18` lower optimal bound in `forageIndex`.
- **Problem:** The comment cites 38 C while the constant is 35 C, and the lower optimal bound is magic.
- **Fix:** Correct the comment to 35 C and extract `FORAGE_OPTIMAL_MIN_TEMP_C = 18`.
