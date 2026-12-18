# Stage 3 - Persistence

## What works (source-verified)

- `src/farmbench/engine/weather.ts#advanceClimateState` (approx. 1262-1316)
  keeps the active regime until its `endsYearIndex`/`endsDay`, then rolls it
  into bounded history (12 records) and writes the next one. It is driven by
  `#createClimateSystem` (`src/farmbench/engine/systems.ts:156`), the single
  catalog-aware authority.
- Whiplash suppression on the live path now substitutes an explicit neutral
  record with reset multipliers (`kind:'neutral'`, `regimeId:'climate-neutral'`,
  1 / 0 / 0) instead of remapping the year to drought or wet
  (approx. 1291-1306). This is the improvement over the previous audit.
- `src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence` (approx.
  96-110) really rejects dry-wet-dry / wet-dry-wet triples.

## Gaps for an agent

- **Nothing turns over in a scored season.** `DAYS_PER_CROP_YEAR` is 365
  (`src/farmbench/core/calendar.ts:6`), the default season horizon is that value
  (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`), and `clock.yearIndex`
  increments only when day 365 rolls (`src/farmbench/engine/clock.ts:122-128`).
  Every regime lasts at least one year (`regimes.json` `min_years: 1`) and ends
  on day 365 (`weather.ts:1249`), so `advanceClimateState` never expires one
  while the agent can act (approx. 1269-1276). Persistence and whiplash are
  unexercised in a 365-day run.
- **Whiplash still sees only wet/dry.** `climateToWeatherRegime` (approx.
  1082-1088) collapses heat to dry and cool to wet before the check, so a
  heat->cool flip is judged a rain whiplash and heat->drought is invisible.
- **The suppressed draw is discarded.** The original candidate never enters
  history, so the agent cannot learn that a heat year was suppressed.
- **The sequence helper disagrees with the live path.**
  `#climateRegimeSequence` draws every year and suppresses per year
  (approx. 1098-1121), while `advanceClimateState` suppresses only at regime
  expiry over history records. It also still remaps identity through
  `weatherToClimateRegime`.
- **Same-regime years repeat exactly.** `#dailyWeather` (approx. 419-457) keys
  every draw on `(seed, day)` only - `yearIndex` is never folded in - and the
  wet-state cache keys on `seed:regime` (`dailyWetStatesForSeed`, approx.
  316-352). In a multi-year run, year 2 of a regime is byte-identical to year 1.
- No regime-change notice is ever emitted (the `CLIMATE_REGIME_CHANGED`
  enabling-tool entry has no producer, `observe-alerts.ts:4439`).

## Verdict

**Implemented, single-authority, and not exercised by the default season.**
