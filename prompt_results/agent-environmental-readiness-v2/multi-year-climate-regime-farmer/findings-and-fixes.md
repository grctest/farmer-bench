# Findings and fixes — multi-year climate regime

Severity: **H** = blocks an advertised capability, **M** = agent can be misled or behavior can drift, **L** = polish/docs. All 8 findings are `[source-verified]`; no runtime probe was performed. **No previously reported finding was resolved** — all eight still reproduce.

## H1 — `weatherYear()` is regime-blind

**Evidence** `[source-verified]`: `src/farmbench/engine/weather.ts:1386-1392` builds 365 days with `dailyWeather(seed, day)` and accepts no climate/catalog argument, while live consumers use `weatherForRunDay` (`weather.ts:1586-1623`) and `systems.ts:169` wires `options.climateCatalog`. The prompt explicitly lists `weatherYear` as a verification target; a caller planning a regime year from it gets neutral baseline weather.

**Fix:** add `weatherYearFor(seed, climate?, catalog?)` delegating to `weatherForRunDay`, and alias/deprecate `weatherYear` to the regime-blind form with a doc note in `lat.md/weather#Climate regimes`.

## H2 — `climateRegimeSequence()` has no live caller

**Evidence** `[source-verified]`: grep of `src/farmbench/**/*.ts` finds only the definition at `weather.ts:880-900`. `advanceClimateState` reimplements suppression inline via `isWhiplashSequence` at `weather.ts:1032-1045`. Behavior exists, but the named, testable API is dead and can drift.

**Fix:** have `advanceClimateState` call `climateRegimeSequence(seed, yearIndex+1, catalog)` or extract a shared `suppressWhiplash(regime, history)` helper used by both.

## M3 — Whiplash suppression ignores heat and cool

**Evidence** `[source-verified]`: `weather.ts:864-870` maps `heat` and `cool` to `normal` in `climateToWeatherRegime`; `calibrated-weather.ts:95-109` `isWhiplashSequence` detects only dry/wet/dry and wet/dry/wet triples. A drought→heat→wet swing (temperature delta +1.5 → +2.5 → −0.5) passes unchecked.

**Fix:** map heat to a dry-like and cool to a wet-like intensity class in `climateToWeatherRegime`, or add an amplitude check on consecutive `temperatureDeltaC` in `advanceClimateState:1032-1045`.

## M4 — Stale `get_climate` description

**Evidence** `[source-verified]`: `tools/registry/advanced-systems.ts:1798-1801` claims the tool "Returns an empty regime when the run is still in neutral year zero", but `weather.ts:1011-1055` draws a real catalog-backed regime for year 0 and `lat.md/weather#Climate regimes` says so.

**Fix:** change the description to "Reports the active catalog-backed regime, bounded history and matching catalog definition; year zero is already regime-labelled."

## M5 — Catalog/fallback shape drift

**Evidence** `[source-verified]`: `CLIMATE_REGIME_SHAPE.cool` is `{precip 1.1, delta -2, shift -4}` (`weather.ts:943-949`) while `catalog/data/climate/regimes.json` `climate-cool` is `{0.95, -2, -5}`. Live runs load the catalog (`systems.ts:53,92,106,169`, `loader.ts:247`), so the fallback is used mainly in catalog-less tests — but the two authorities disagree.

**Fix:** load the catalog once in `createClimateSystem` and pass it to every `climateRegimeStateForYear` call; add a drift assertion test comparing the fallback table with `regimes.json`.

## M6 — Season shift skipped by `advanceStandDay`

**Evidence** `[source-verified]`: `phenology.ts:533-539` `advanceStandDay` calls `gddForDay(stand.baseTempC, tMinC, tMaxC, ...)` with no `growingSeasonShiftDays`, while `agronomy.ts:883-890` passes `climate?.regime?.growingSeasonShiftDays ?? 0`. A new `advanceStandDayWithClimate` exists at `phenology.ts:1018` but has no callers and takes chilling/photoperiod inputs, not the season shift.

**Fix:** add `growingSeasonShiftDays = 0` to `advanceStandDay` (and to `advanceStandDayWithClimate`), forward it to `effectiveGddForDay`/`gddForDay`, and pass the persisted regime shift from every caller.

## L7 — `WET_DRY_MARKOV` convention unconfirmed

**Evidence** `[source-verified]`: `calibrated-weather.ts:127-138` explicitly flags the wet-after-wet/wet-after-dry reading as provisional pending source confirmation.

**Fix:** confirm the source convention before treating persistence bands as calibrated, then remove the provisional note and record the decision in `lat.md/weather#Daily weather`.

## L8 — No planning/regime-control tool

**Evidence** `[source-verified]`: `advancedSystemsToolEntries` (`advanced-systems.ts:1918-1939`) contains only the read-only `climateTool` (`:1791-1816`); a grep for `get_climate_plan` across `src/farmbench` and `lat.md` returns nothing. No crop/date recommendation derives from the regime definition.

**Fix:** add a read-only `get_climate_plan` returning a crop/date sketch from `growing_season_shift_days` and `precipitation_multiplier`, with `enablingTool: 'plant_field'`.

## Previously reported, now resolved

**None.** All eight prior findings still reproduce at the current line numbers. The prior "verified correct" set also holds: `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem`, `applyClimateRegime`, `weatherYear`, `coherentRegimeSequence`, `WET_DRY_MARKOV` and `loadClimateCatalog` all exist at the stated names; compound-disaster symbols are re-exported from `weather.ts:1650-1656`.

## Verified correct (not findings)

- `weather.ts:955-1005` `climateRegimeStateForYear` prefers the catalog definition and falls back only when absent; `weather.ts:1011-1055` `advanceClimateState` rolls expired regimes into bounded history with deterministic severity.
- `weather.ts:1526-1535` applies the regime's precipitation/temperature/season shift to daily weather through `weatherForRunDay`.
- No live model provider was invoked; no runtime probe was claimed.
