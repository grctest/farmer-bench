# Findings and fixes (enhanced) - bee-foraging-weather farmer

Canonical cleaned list. Evidence class for every entry: **source-verified**. Runtime not re-probed.

## M1 [Medium] - Prompt-cited `pollinationForageWeather` is a dead helper

- **File/symbol:** `src/farmbench/engine/agronomy.ts#pollinationForageWeather` (`:403-407`), which wraps `#resolvePollinationForageWeather` (`:360-401`, called only from `:406`). Live path: `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor` (`:8-28`), called from `engine/agronomy.ts:1347` and `engine/crop-completion-harvest.ts:1198`.
- **Why it matters:** the documented/testable forage path is not the one the engine runs; a maintainer or agent can validate the wrong function while the live policy drifts. The dead helper also duplicates the temperature/rain/wind math already in `bees.ts#forageWeatherFactor` (`agronomy.ts:346-358`).
- **Improved fix:** delete `pollinationForageWeather` + `resolvePollinationForageWeather` + `pollinationForageGrade` and cite `canonicalPollinationFactor` in docs, or make `canonicalPollinationFactor` route through the resolved helper so there is one authority. Update the breeding-stage and harvest call sites in the same change.
- **Positive regression:** a seeded `rg pollinationForageWeather src/` returns no definition and the docs/tests reference only `canonicalPollinationFactor`.
- **Negative regression:** pollination factor for a given field weather is unchanged bit-for-bit at both call sites.

## M2 [Low, corrected from Medium] - Honey grade does not carry forage weather/dearth

- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#honeyGrade` (`:128-180`); inputs assembled at `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` (`:107-142`); sale multiplier `src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier` (`:197-215`).
- **Why it matters:** grade ignores rain/wind/temperature during foraging and dearth history, so two hives with identical stored honey but very different foraging seasons can grade the same. It is *not* true that grade has no weather dimension: floral purity defaults from bloom state (92/88/80) and moisture from ambient humidity (`bees-winter-storage.ts:118-122`). The original "dearth-starved harvest can still grade A" example does not reproduce: a non-blooming field yields purity <= 88, capping grade at B (A requires purity >= 90, `apiary-quality.ts:155-156`).
- **Improved fix:** add a dearth/forage-history term where the grade inputs are assembled (storage settlement), e.g. lower purity or raise moisture after sustained `forageDearthTicks`, or explicitly document that grade excludes flight weather. Leave the pure `honeyGrade` signature alone so other outlets are unaffected.
- **Positive regression:** the same honey from a colony with a long dearth streak grades no better than from a colony with normal forage, all else equal.
- **Negative regression:** a residue violation still forces `processing`, and a normal-weather lot keeps its current grade and price multiplier.

## L1 [Low] - Out-of-band temperature floors at 0.2 instead of 0

- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#forageIndex` (`:421-427`).
- **Why it matters:** extreme heat/cold never grounds foragers, unlike driving rain (`:420`), so a frozen or scorching day still yields nectar.
- **Improved fix:** return 0 (or a named, justified floor) outside the 12-35 C band.
- **Positive regression:** `forageIndex` at -10 C or 40 C while blooming is 0 (or the named floor).
- **Negative regression:** a day at 25 C with no rain/wind still returns 1.

## L2 [Low] - Multiple temperature models for "forage weather"

- **File/symbol:** `src/farmbench/engine/apiary-quality.ts#forageIndex` (`:398-448`, tMax-based) vs `src/farmbench/engine/bees.ts#forageWeatherFactor` (`:724-748`, mean-based); third copy `src/farmbench/engine/agronomy.ts#pollinationForageGrade` (`:346-358`).
- **Why it matters:** the same day can be scored differently by the colony loop, the pollination loop and the settlement loop.
- **Improved fix:** one shared temperature/rain/wind helper consumed by all three; keep `forageIndex`'s frost/bloom/smoke/drought terms as an outer layer.
- **Positive regression:** for identical weather inputs all three callers return the same base score.
- **Negative regression:** `forageIndex`'s bloom-dearth and frost penalties still apply on top.

## L3 [Low] - Stale sync comment and hardcoded optimal bound

- **File/symbol:** `src/farmbench/engine/apiary-quality.ts:37-42` (comment says `FORAGE_MAX_BLOOM_TEMP_C (38 C)`), `:36` (constant is 35), `:425` (literal 18).
- **Why it matters:** a maintainer following the comment would mis-calibrate the band; the lower optimal bound is magic.
- **Improved fix:** correct the comment to 35 C and extract `FORAGE_OPTIMAL_MIN_TEMP_C = 18`.
- **Positive regression:** the comment's cited value equals the constant and the band uses the named constant.
- **Negative regression:** band behaviour (0.65 marginal, 1 optimal, 0.2 outside) is unchanged.

## NEW-BF-01 [Medium] - Observation forage/bloom/nectar window is not colony-specific

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` (`:2695-2831`): `nectarField` from the most recently cut field or `fields[0]` (`:2713-2717`), `inBloom: apiaryBloomActive(clock.day)` (`:2757`), `forageIndex({ blooming: apiaryBloomActive(clock.day) })` (`:2801-2814`). Compare the live loop `src/farmbench/engine/bees.ts:1165-1208` (seam field bloom + cut blackout + `WILDFLOWER_GAP_FACTOR`) and `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` (`:1200-1240`).
- **Why it matters:** the agent's general observation reports a forage index and bloom flag that can differ from the multiplier applied to each hive's honey gain, and a single `nectarWindow` shared by every colony. During a 45-day post-cut blackout the observation can show full calendar bloom; outside the calendar it can show dearth on a flowering field.
- **Improved fix:** compute the per-colony bloom/forage/nectar window from the colony's seam field and cut ordinal (reuse `apiaryObservationProjection`), and attach the window per colony rather than once globally.
- **Positive regression:** a colony on a field cut within 45 days shows `nectarBlackout: true`, the dearth-penalised `forageIndex`, and `enablingTool: harvest_field`.
- **Negative regression:** a colony on a flowering bloom-crop field keeps its bloom-consistent index, and a colony with no seam still falls back to the calendar.
