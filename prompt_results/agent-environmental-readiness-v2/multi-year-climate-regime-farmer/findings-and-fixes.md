# Findings and fixes — multi-year climate regime

Severity: **H** = high, **M** = medium, **L** = low. All findings **source-verified**; **no runtime probe** (`bun` unavailable).

## H1 — `weatherYear()` is regime-blind

**Evidence:** `src/farmbench/engine/weather.ts:1386-1392` builds 365 days with `dailyWeather(seed, day)` and takes no climate argument, while every live consumer uses `weatherForRunDay` (`weather.ts:1586-1623`). The prompt explicitly lists `weatherYear` as a symbol to verify; a caller using it to plan a regime year receives neutral baseline weather.
**Fix:** re-export a regime-aware `weatherYearFor(seed, climate, catalog)` that delegates to `weatherForRunDay`, and deprecate/alias `weatherYear` to `weatherYearFor(seed, undefined)` with a doc note in `lat.md/weather#Climate regimes`.

## H2 — `climateRegimeSequence()` has no live caller

**Evidence:** grep across `src/farmbench` finds only the definition at `weather.ts:880-900`. `advanceClimateState` (`:1011-1055`) reimplements the suppression inline, so behavior exists but the named, testable API is dead and can drift.
**Fix:** have `advanceClimateState` call `climateRegimeSequence(seed, yearIndex + 1, catalog)` (or a shared `suppressWhiplash(regime, history)` helper used by both) so one authority owns suppression.

## M3 — Whiplash suppression ignores heat and cool

**Evidence:** `climateToWeatherRegime` maps heat/cool to `normal` (`weather.ts:864-870`); `isWhiplashSequence` only detects dry/wet triples (`calibrated-weather.ts:95-109`). A drought→heat→wet swing passes unchecked despite large `temperature_delta_c` swings.
**Fix:** extend the weather-regime mapping to include `heat`→`dry`-like and `cool`→`wet`-like *intensity* classes, or add an amplitude-based suppression that compares consecutive `temperatureDeltaC` signs in `advanceClimateState:1030-1045`.

## M4 — Stale `get_climate` description

**Evidence:** `advanced-systems.ts:1799-1800` claims an empty regime in "neutral year zero"; source draws a real regime for year 0 (`weather.ts:842-861`, `:1011-1055`) and `lat.md/weather#Climate regimes` says so.
**Fix:** change the description to "Reports the active catalog-backed regime, bounded history and catalog definition; year zero is already regime-labelled."

## M5 — Catalog/fallback shape drift

**Evidence:** `CLIMATE_REGIME_SHAPE.cool` (`weather.ts:943-949`) is `{precip 1.1, delta -2, shift -4}` vs `regimes.json:64-77` `{0.95, -2, -5}`; `heat` fallback shift +10 matches catalog, others differ similarly.
**Fix:** load the catalog once in `createClimateSystem` and pass it to every `climateRegimeStateForYear` call; keep the fallback only for catalog-less unit tests and add a drift assertion test comparing the two tables.

## M6 — Season shift skipped by `advanceStandDay`

**Evidence:** `phenology.ts:539` calls `gddForDay(...)` with no `growingSeasonShiftDays`, while `agronomy.ts:883-890` passes `climate?.regime?.growingSeasonShiftDays ?? 0`.
**Fix:** add an optional `growingSeasonShiftDays = 0` parameter to `advanceStandDay` and forward it to `gddForDay`; pass the persisted regime shift from every caller.

## L7 — `WET_DRY_MARKOV` convention unconfirmed

**Evidence:** `calibrated-weather.ts:132-138` flags the wet-after-wet/wet-after-dry reading as provisional.
**Fix:** confirm the source convention before treating persistence bands as calibrated; record the confirmation in `lat.md/weather#Daily weather`.

## L8 — No planning/regime-control tool

**Evidence:** `advancedSystemsToolEntries` (`advanced-systems.ts:1918-1939`) contains only the read-only `climateTool`; no crop/date recommendation uses the regime (`foundation.ts:495` is a status hint only).
**Fix:** add a read-only `get_climate_plan` that returns a crop/date sketch derived from the definition (shift days, precip multiplier), with `enablingTool: 'plant_field'`, so the agent can act on the baseline without a control surface.

## Non-findings (verified correct)

- Prompt-cited `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem`, `applyClimateRegime`, `weatherYear`, `coherentRegimeSequence`, `WET_DRY_MARKOV` and `loadClimateCatalog` all exist at the stated file/name.
- `COMPOUND_DISASTER_CAMPAIGNS`/`compoundDisasterSchedule`/`activeCompoundDisasters` are defined in `weather-compound-disasters.ts` and re-exported from `weather.ts:1649-1656` (relevant to the sibling compound-disaster audit).
- No runtime probe was claimed or performed.
