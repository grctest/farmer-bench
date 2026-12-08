# Bee-foraging-weather farmer - enhanced audit

Scope: re-verified the original honey-apiary readiness audit (temperature/rain/wind -> `forageIndex` -> colony honey gain and pollination settlement -> harvest/grade) against current `src/farmbench`, using the prompt's seven-stage checklist. Runtime was not re-probed; fixed setup for a future probe: seed 42, current ruleset, 365 days (the prompt's `--seed 1` is an example).

Original verdict: **Pass with caveats**. Enhanced verdict: **Pass with caveats** (unchanged; one new observation-side caveat added).

Counts: confirmed 4, corrected 1, invalidated 0, new 1.

Top 3 issues in this area:

1. **M1 (Medium)** - the prompt-cited `pollinationForageWeather` is still a dead helper (`agronomy.ts:403-407`; no caller in `src/`), while the live path is `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`).
2. **NEW-BF-01 (Medium)** - the general apiary observation computes `inBloom`, `forageIndex` and `nectarWindow` from the calendar and one global field (`observe-views.ts:2713-2717`, `:2757`, `:2801-2814`) instead of the colony's seam field and cut blackout, so the agent sees a different forage signal from the one driving its hives (`bees.ts:1165-1208`).
3. **M2 (corrected, Low)** - honey grade is *not* weather-free: bloom activity sets floral purity and ambient humidity sets honey moisture (`bees-winter-storage.ts:107-122`). The real remaining gap is that forage weather/dearth history is not an input.
