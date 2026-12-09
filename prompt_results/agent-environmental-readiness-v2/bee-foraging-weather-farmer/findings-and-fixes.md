# Findings and fixes — bee-foraging-weather farmer

Severity-ranked with exact file/symbol fixes.

## Summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 3 |

## Medium

### M1 — Prompt-cited `pollinationForageWeather` is a dead helper

- **Where:** `src/farmbench/engine/agronomy.ts#pollinationForageWeather` (definition only; no caller in `src/`). The live path is `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`.
- **Problem:** The documented/testable pollination forage path is not the one the engine runs, so an agent or maintainer could validate the wrong function while the real path drifts.
- **Fix:** Either route `canonicalPollinationFactor` through `pollinationForageWeather` (so there is one authority), or delete `pollinationForageWeather` and update the docs/tests to cite `canonicalPollinationFactor`. Add a `lat.md` note on the single live path.
- **Re-verified:** `agronomy.ts:403-407` is the only occurrence in `src/` (source-verified); `agronomy-field-weather.ts:8-28` is the live path.
- **Fix assessment:** **Needs improvement.** Prefer deleting the dead helper (or documenting it as a what-if). Routing the live path through it would swap the state-derived `forageWeatherFactor` for `resolvePollinationForageWeather`, whose result is tagged `source: 'caller'` with `ignoredArgs` (`agronomy.ts:395-399`) - a trust-boundary regression. If the helper is kept as a what-if, rename it to say so.

### M2 — Honey grade is not weather-driven

- **Where:** `src/farmbench/engine/apiary-quality.ts#honeyGrade` (inputs: residue, smoke, storage days, moisture) and `#honeyGradeFromHiveState`.
- **Problem:** Weather-depressed nectar reduces quantity only; a dearth-starved harvest can still grade A. Since grade drives the sale multiplier and book value, weather has no quality dimension.
- **Fix:** Feed dearth/forage history into `honeyGrade` (e.g. a dearth-days component lowering grade or moisture) or document explicitly that grade is weather-independent. If changed, update `honeyGradeFromHiveState` and the `scoring.ts` book-value test.
- **Re-verified:** `apiary-quality.ts:128-180` takes only moisture, purity, crystallization, residue and smoke; `honeyGradeFromHiveState` (`:691-709`) defaults moisture to 17.5 and purity to 92, so a weather-starved harvest still grades A (source-verified).
- **Fix assessment:** **Valid as written**, but note the same defect is visible to the bloom-calendar lens (grade is computed from hive state, not nectar history); one owner should change `honeyGrade` inputs to avoid two divergent weather-quality formulas. Keep the default path deterministic when the new input is absent.

## Low

### L1 — Out-of-band temperature floors at 0.2 instead of 0

- **Where:** `src/farmbench/engine/apiary-quality.ts#forageIndex` (`tempScore` = 0.2 outside 12–35 C).
- **Problem:** Extreme heat/cold never grounds foragers, unlike driving rain.
- **Fix:** Return 0 (or a much smaller floor) outside the bloom band, or justify the floor in a comment and expose it as a named constant.
- **Re-verified:** `apiary-quality.ts:421-427` returns `0.2` outside 12-35 C (source-verified). The wind term has the same 0.2 floor (`:428-429`), so lowering only the temperature floor keeps a windy day from zeroing the index.
- **Fix assessment:** **Valid as written**. If the floor is changed to 0, the frost penalty and rain term still make a cold wet day 0; ensure the driving-rain early return (`:420`) is not relied on for the non-blooming case.

### L2 — Two temperature models for "forage weather"

- **Where:** `forageIndex` (tMax-based, `apiary-quality.ts`) vs `forageWeatherFactor` (mean-based, `bees.ts#forageWeatherFactor`).
- **Problem:** The same day can be scored differently by the colony loop and the pollination loop.
- **Fix:** Have `forageWeatherFactor` call the shared `forageIndex` temperature component (or vice versa), so one temperature curve governs both.
- **Re-verified:** `forageIndex` is tMax-based (`apiary-quality.ts:421-427`); `forageWeatherFactor` is mean-based (`bees.ts:743-747`) and is the one consumed by `canonicalPollinationFactor` (`agronomy-field-weather.ts:21-26`) (source-verified).
- **Fix assessment:** **Valid as written**. Extract a single temperature-score helper rather than calling `forageIndex` from `forageWeatherFactor`, because `forageIndex` also folds rain/wind/frost/bloom/smoke/drought and would double-apply the rain term the pollination path already multiplies.

### L3 — Stale sync comment and hardcoded optimal bound

- **Where:** `src/farmbench/engine/apiary-quality.ts` comments above `FORAGE_OPTIMAL_MAX_TEMP_C` ("must stay below FORAGE_MAX_BLOOM_TEMP_C (38 C)") and the literal `18` lower optimal bound in `forageIndex`.
- **Problem:** The comment cites 38 C while the constant is 35 C, and the lower optimal bound is magic.
- **Fix:** Correct the comment to 35 C and extract `FORAGE_OPTIMAL_MIN_TEMP_C = 18`.
- **Re-verified:** `apiary-quality.ts:37-42` still says "(38 C)" while `FORAGE_MAX_BLOOM_TEMP_C = 35` (`:36`), and `18` is a literal at `:425` (source-verified).
- **Fix assessment:** **Valid as written**. No behavioural change; keep the constant next to the other band constants so the sync comment has one place to drift.

## New findings (enhancement pass)

### NEW-01 [Medium] Per-hive `forageIndex` readout uses the calendar bloom while the colony loop uses field bloom

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-views.ts:2801-2814` (readout, `blooming: apiaryBloomActive(clock.day)`) vs `src/farmbench/engine/bees.ts:1165-1208` (simulation, `blooming` from `bloomBonusForField` when a field seam exists).
- **Problem:** For a hive with a field seam, the nightly colony loop sets `blooming` from the field's stand (`bloomBonusForField`, `apiary-quality.ts:850-894`) while the observation readout sets it from the wildflower calendar (`bees.ts:678-687`). The two disagree whenever a field blooms outside a calendar window or a calendar window is active over a non-blooming field. Because `blooming` switches the `FORAGE_DEARTH_FLOOR` (0.3) term (`apiary-quality.ts:433`), the agent can be shown a forage index materially different from the one multiplying its honey gain (`bees.ts:1233`), and the dearth/alarm logic that keys on `bloomMultiplier` (`bees.ts:1192-1198`) is invisible in the readout.
- **Exact fix:** Publish the same bloom authority in both places - either export a `bloomingForColony(state, colonyId, day)` helper used by the loop and the view, or have the view call the same `bloomBonusForField` seam computation. Keep `apiaryBloomActive` only for the wildflower gap factor.
- **Positive regression:** A hive beside a flowering sunflower field outside a calendar window shows the same (high) forage index in `get_apiary_quality` as the one the nightly loop uses.
- **Negative regression:** An unplaced hive still shows the calendar-derived wildflower index, and a hive on a mown field still shows the dearth floor.

## Enhancement pass summary

| Disposition | Findings |
|---|---|
| Confirmed | M1, M2, L1, L2, L3 |
| Corrected | none |
| Invalidated | none |
| New | NEW-01 (Medium) |

All six are source-verified; runtime was not re-probed. The verdict stays **Pass with caveats**: the
weather-gated forage path is live, but the readout/loop bloom authority differs and honey grade is
still weather-independent.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| M1 | Medium | OPEN | `pollinationForageWeather` is still exported with no caller (`engine/agronomy.ts:418`); the live path is `canonicalPollinationFactor` (`engine/agronomy-field-weather.ts:8-28`). |
| M2 | Medium | OPEN | `honeyGrade` still takes only moisture/purity/crystallization/residue/smoke (`engine/apiary-quality.ts:128-134`); `honeyGradeFromHiveState` defaults purity 92 and moisture 17.5 with no dearth input (`:691-709`). |
| L1 | Low | OPEN | Out-of-band `tempScore` still floors at 0.2 (`engine/apiary-quality.ts:421-427`); the wind term also floors at 0.2 (`:429`). |
| L2 | Low | OPEN | `forageIndex` still scores `tMaxC` (`engine/apiary-quality.ts:421-427`) while `forageWeatherFactor` scores the mean (`engine/bees.ts:743-747`); no shared temperature helper. |
| L3 | Low | OPEN | Sync comment still says "(38 C)" (`engine/apiary-quality.ts:39-40`) against `FORAGE_MAX_BLOOM_TEMP_C = 35` (`:36`); 18 is still a literal (`:425`). |
| NEW-01 | Medium | OPEN | Readout uses calendar `apiaryBloomActive(clock.day)` (`engine/observe-views.ts:2808`) while the nightly loop uses field `bloomBonusForField(...).blooming` (`engine/bees.ts:1170-1190`). |
<!-- closure-pass:end -->
