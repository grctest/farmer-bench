# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md`.

Method: static source verification plus fixed-seed runtime probes (seeds 1, 2,
3, 6, 7) through `createRun`/`createSession` and the public dispatcher.
Evidence classes: `source-verified`, `runtime-probed`, `artifact`.

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | Day-1 orientation is regime-blind. `createRun`/`buildStartingState` never seed `state.climate`; the year-0 regime is created only on the first climate tick. Before it, `get_climate` returns `regime: null` and `get_observation.weather.forecastBand.regime` is always `normal`. On seed 2 the year-0 regime is `drought`; the pre-tick agent sees `normal` and `pWetTomorrow 0.26` vs `dry` and `0.169` after the tick. Root: `src/farmbench/engine/facade.ts#createRun`, `src/farmbench/engine/scenario.ts#buildStartingState`, `src/farmbench/engine/weather.ts#createClimateSystem`. | Seed `state.climate` at run creation with `advanceClimateState(undefined, state.clock, seed, catalog.climate)`; make the climate system an idempotent rollover; pass `catalog.climate` through all read paths so the no-climate fallback never uses hard-coded bands. |
| F-02 | High | Live persisted-regime path never shifts ET0. `applyClimateRegimeState` (`src/farmbench/engine/weather.ts`) adjusts tMin/tMax/precip/solar/wind but leaves `et0Mm` at the pre-regime value; the fallback `applyClimateRegime` does scale ET0 (drought 1.25, wet 0.9, heat 1.3, cool 0.85). Probe: annual ET0 1617.6 mm identical across neutral/drought/wet/heat/cool while precip ranged 403.7–1522.7 mm. | Scale or recompute `et0Mm` in `applyClimateRegimeState` from the post-regime temperature/shape, consistent with `applyClimateRegime`; add a test pinning `drought/heat > neutral > wet/cool` ET0. Consolidate on one authority. |
| F-03 | High | No regime control or regime-aware planning/outlook tool. `get_climate` is read-only and reports only the active record; there is no next-year outlook, no regime-conditioned crop/planting recommendation, and no `enablingTool` link from the observation climate block. | Either document the regime as purely exogenous and add a read-only `outlook`/`expectedRemainingYears` block plus multiplier readout to `get_climate`, or add a `advanced-systems.ts` regime-selection tool routed through `run-config`. Add `enablingTool: 'get_climate'` hints to `observe-views.ts`. |
| F-04 | Medium | `src/farmbench/engine/weather.ts#weatherYearFor` has zero production callers; the full-year helper used by calibration/tests (`weatherYear`) calls `dailyWeather(seed, day)` with no climate and is regime-blind. | Route calibration/reference/year sweeps through `weatherYearFor(seed, state.climate, catalog)`, or delete the dead helper. |
| F-05 | Medium | Multi-year persistence, duration bands and whiplash suppression cannot fire in a default 365-day (year-0-only) attempt; the committed reference artifact is `years: 1`. Only `--years > 1` exercises them. | Add a committed 3–5-year fixed-seed reference run and a unit test driving rollover with duration/whiplash; surface a regime timeline in run reports. |
| F-06 | Medium | Catalog `annual_probability` values sum to 0.90; the residual 10% is silently assigned to `neutral` (`climateRegimeForYear` loop fallthrough), and the default-off `variable` band also resolves to `neutral`. 5,000-seed probe: neutral 0.632, drought 0.131, wet 0.103, heat 0.074, cool 0.061. `parseClimateCatalog` does not validate the sum. | Normalize/validate `annual_probability` sum in `src/farmbench/catalog/climate.ts#parseClimateCatalog`, or declare the residual explicitly in the catalog and add it to neutral. |
| F-07 | Low | Whiplash suppression sets `regimeId: 'climate-neutral'`, which does not match the catalog id `climate-normal`; `get_climate` looks the definition up by `regimeId` and returns `definition: null`. Suppression also keeps the candidate's `endsYearIndex`/duration instead of neutral's. | Use the catalog neutral id (`catalog?.regimes.find(r => r.kind === 'neutral')?.id ?? 'climate-normal'`) and recompute the neutral duration band when suppressing in `advanceClimateState`. |
| F-08 | Low | `climateRegimeSequence` has one occurrence in `src/` (tests only); the live multi-year authority is `advanceClimateState` (duration-aware), so the helper can disagree with runtime and collapses heat→dry / cool→wet before the whiplash check. | Make `climateRegimeSequence` the shared multi-year authority, or rename it to a test helper and pin `advanceClimateState`'s sequence; decide whether heat/cool should be distinguished in the whiplash classifier. |
| F-09 | Low | `get_climate` has no hand-written schema; `exportToolSchemas()` exposes the generic read fallback (`days, fromDay, limit, mode, toDay, yearIndex, zone_id`) that the handler never reads. Description is stale ("empty regime when the run is still in neutral year zero"). | Add a closed `inputSchema` to `climateTool` in `advanced-systems.ts`, register it in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and update the description. |
| F-10 | Low | `get_observation.climate` publishes only regime identity/ends + extreme pack (no applied multipliers or growing-season shift) and no `enablingTool`; `forecastBand` has no `enablingTool`. | Add effective multipliers/season shift and `enablingTool: 'get_climate'` in `observe-views.ts#buildObservationContext` / `projectWeatherView`. |
| F-11 | Low | The `multi-year-climate-regime-farmer` counterfactual in `src/farmbench/runner/lifecycle-drivers-environmental.ts` is a generic `cropLens(..., 170, 60, ...)` yield patch, not a climate-regime mechanism (same generic shape as the rainfall lens). | Replace with a regime-driven counterfactual (force drought vs neutral/wet on the same seeded state and compare NAV). |
| F-12 | Info | The no-persisted-climate fallback (`resolveWeatherForDay`) calls `climateRegimeForYear` with no catalog from observation read paths, using hard-coded thresholds that differ from the catalog. | Resolved by seeding `state.climate` early (F-01) and threading the catalog through every `weatherForStateRead` call. |

## Regression tests to add

- Positive: seed 2 (or another drought seed) reads the year-0 regime on the
  first `get_climate`/`get_observation` call before any tick.
- Negative: neutral seed reads neutral (no false drought).
- ET0: drought/heat > neutral > wet/cool over a fixed seed.
- Persistence: `advanceClimateState` rollover preserves a 3-year drought and
  records it in `history`; whiplash history [wet, drought] + candidate wet →
  neutral with catalog neutral id.
- Schema: `get_climate` inputSchema has no unread keys.

## Notes

- Prior report contents were replaced; this run re-derives findings from the
  current tree and adds runtime probes.
- No full 1,460-tick tool-driven season was executed; the committed
  `docs/reference/scripted-year-baseline.json` supplies the fixed-seed 365-day
  profit evidence.
- `src/`, tests, catalogs, config and `lat.md/` were not modified during the
  2026-12-28 audit pass; the 2026-12-30 implementation pass modified them as
  recorded in the Implementation status table below.

## Implementation status

Implemented and verified in the current tree on 2026-12-30. All findings are
resolved; the regime remains exogenous by design (F-03 resolved via the
report's read-only outlook/effective-shift option rather than a control tool).

| Id | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/facade.ts#createRun` seeds `state.climate` via `advanceClimateState`; `src/farmbench/engine/weather.ts#createClimateSystem` stays idempotent | `multi-year-climate-regime.test.ts`: day-1 `get_climate`/`get_observation` match the seed draw before any tick |
| F-02 | High | Implemented and verified | `src/farmbench/engine/weather.ts#REGIME_ET0_MULTIPLIER`, `applyClimateRegimeState`, `applyClimateRegime`, `resolveWeatherForDay` | `multi-year-climate-regime.test.ts`: drought/heat ET0 > neutral > wet/cool |
| F-03 | High | Implemented and verified (exogenous read-only outlook) | `src/farmbench/tools/registry/advanced-systems.ts#climateTool` publishes `outlook.expectedRemainingYears`, `outlook.regimeProbabilities`, `planning`, `effectiveShifts`; `observe-views.ts` adds `enablingTool: 'get_climate'` | `multi-year-climate-regime.test.ts`: day-1 outlook/planning/effective shift; observation enabling hints |
| F-04 | Medium | Implemented and verified | Dead `weatherYearFor` removed from `src/farmbench/engine/weather.ts`; `weatherYear(seed, climate?, catalog?)` now supports regime-aware sweeps | `multi-year-climate-regime.test.ts`: regime-aware year sweep differs from the regime-blind baseline |
| F-05 | Medium | Implemented and verified | `docs/reference/climate-regime-multi-year-baseline.json`; `src/farmbench/runner/scripted.ts#ScriptedRunResult.climateTimeline`; `advanceClimateState` rollover | `multi-year-climate-regime.test.ts`: 6-year rollover/history, committed multi-year baseline match, whiplash suppression |
| F-06 | Medium | Implemented and verified | `src/farmbench/catalog/climate.ts#parseClimateCatalog` validates sum = 1; `src/farmbench/catalog/data/climate/regimes.json` neutral = 0.60; `weather.ts#climateRegimeForYear` normalizes weights | `multi-year-climate-regime.test.ts`: catalog sum and invalid-sum throw |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/weather.ts#advanceClimateState` suppresses via `climateRegimeStateForYear(..., 'neutral')` | `multi-year-climate-regime.test.ts`: suppressed record has catalog `climate-normal` id and neutral duration band |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/weather.ts#climateRegimeSequence` now drives a year-by-year `advanceClimateState` rollover | `multi-year-climate-regime.test.ts`: sequence equals the persisted rollover sequence for 8 years |
| F-09 | Low | Implemented and verified | `src/farmbench/tools/registry/advanced-systems.ts#climateTool.inputSchema` closed to `includeHistory`/`includeDefinition`; keys registered in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; description corrected | `multi-year-climate-regime.test.ts`: schema keys and honored args; `bun scripts/check-ignored-args.ts` reports `get_climate` clean |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#buildObservationContext` / `projectWeatherView` publish effective shifts, `enablingTool: 'get_climate'` on climate and `forecastBand`; `catalog.climate` threaded through read paths | `multi-year-climate-regime.test.ts`: day-1 observation climate/forecastBand hints and effective shifts |
| F-11 | Low | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#multiYearClimateRegimeLens` forces neutral vs drought regimes and derives the stand through `etDeficitYieldFactor`/`gddForDay` | `multi-year-climate-regime.test.ts`: lens differs in climate regime and NAV (not a raw crop patch) |
| F-12 | Info | Implemented and verified | `facade.ts#createRun` seeds `state.climate`; `observe-views.ts` and `observe.ts` pass `catalog.climate` to every `weatherForStateRead` read | `multi-year-climate-regime.test.ts`: day-1 `get_climate` resolution with `catalog.climate` |

