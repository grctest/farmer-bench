# Findings and fixes — multi-year climate regime

Severity: **H** = blocks advertised capability, **M** = drift/misleading behavior, **L** = polish. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. Every stale finding was re-checked; the live season-shift claim is narrowed/resolved.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H1 | High | `weatherYear()` is regime-blind | OPEN (dead API) | 2,7 |
| H2 | High | `climateRegimeSequence()` has no live caller | OPEN | 2 |
| M3 | Medium | Whiplash suppression ignores heat/cool | OPEN | 3 |
| M4 | Medium | Stale `get_climate` description | OPEN | 1 |
| M5 | Medium | Catalog/fallback shape drift | OPEN | 4 |
| L7 | Low | `WET_DRY_MARKOV` convention provisional | OPEN | 3 |
| L8 | Low | No planning/regime-control tool | OPEN | 5,6 |

## H1 — `weatherYear()` regime-blind (OPEN)

- **Evidence [source-verified]:** `weather.ts:1400-1406` builds 365 days with `dailyWeather(seed, day)`, no climate/catalog argument; no callers. Live consumers use `weatherForRunDay` (`weather.ts:1547+`, `observe-views.ts:2144`).
- **Fix:** add `weatherYearFor(seed, climate?, catalog?)` delegating to `weatherForRunDay`; alias/deprecate the raw form with a doc note.

## H2 — `climateRegimeSequence()` uncalled (OPEN)

- **Evidence [source-verified]:** only definition at `weather.ts:894-914`; `advanceClimateState:1047-1049` reimplements suppression inline.
- **Fix:** call it from `advanceClimateState` or extract a shared `suppressWhiplash(regime, history)` helper used by both.

## M3 — Heat/cool whiplash unchecked (OPEN)

- **Evidence [source-verified]:** `climateToWeatherRegime:878-883` maps heat/cool to normal; `isWhiplashSequence` (`calibrated-weather.ts:95-110`) detects only dry/wet/dry and wet/dry/wet triples.
- **Fix:** map heat to dry-like and cool to wet-like intensity, or add a `temperatureDeltaC` amplitude check.

## M4 — Stale tool description (OPEN)

- **Evidence [source-verified]:** `advanced-systems.ts:1956` claims an empty regime in neutral year zero; `weather.ts:851-875` draws a real regime for year 0 (runtime-probed seed 1 = drought).
- **Fix:** update the description.

## M5 — Catalog/fallback drift (OPEN)

- **Evidence [source-verified]:** `CLIMATE_REGIME_SHAPE.cool` = `{1.1, -2, -4}` (`weather.ts:957-961`) vs `regimes.json` `climate-cool` `{0.95, -2, -5}`.
- **Fix:** load catalog once in `createClimateSystem`; add a drift assertion test.

## L7 — Provisional Markov convention (OPEN)

- **Evidence [source-verified]:** `calibrated-weather.ts:135` flags wet-after-wet/wet-after-dry wording as provisional.
- **Fix:** confirm source convention and remove the note.

## L8 — No planning tool (OPEN)

- **Evidence [source-verified]:** `advancedSystemsToolEntries:2074-2099` contains only read-only `climateTool`; no `get_climate_plan` in `src/**` or `lat.md/`.
- **Fix:** add a read-only `get_climate_plan` with `enablingTool: 'plant_field'`.

## Now resolved / narrowed

- **M6 (stale: "season shift skipped by `advanceStandDay`") — RESOLVED as a live-path claim.** The live thermal path passes the shift: `quarterlyCropGdd` (`agronomy.ts:686-701`) forwards `climate.regime.growingSeasonShiftDays` at `:862-866`, and `lat.md/weather.md:41` documents it. `advanceStandDay` (`phenology.ts:533`) and `advanceStandDayWithClimate` (`:1018`) remain shift-less but have **zero callers**, so this is only dead-API drift — not counted as an open finding.
- Verified-correct set holds: `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem`, `applyClimateRegime`, `coherentRegimeSequence`, `WET_DRY_MARKOV`, `loadClimateCatalog` all exist at the stated names.

## Fix order

1. H2 + H1 (single authority and regime-aware year API), 2. M3 + M5, 3. M4 + L7 + L8.
