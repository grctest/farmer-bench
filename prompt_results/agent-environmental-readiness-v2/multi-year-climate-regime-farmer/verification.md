# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified`, `runtime-probed`, `artifact`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/weather.ts#climateRegimeForYear` | yes | yes | yes | 5 |
| `src/farmbench/engine/weather.ts#advanceClimateState` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#createClimateSystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#weatherYear` | yes | yes | yes | 4 |
| `src/farmbench/engine/weather.ts#weatherYearFor` | yes | yes | yes | **1 (declaration only)** |
| `src/farmbench/engine/weather.ts#applyClimateRegime` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#applyClimateRegimeState` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#climateRegimeSequence` | yes | yes | yes | **1 (declaration only)** |
| `src/farmbench/engine/weather.ts#assertClimateRegimeShapeMatchesCatalog` | yes | yes | yes | 2 |
| `src/farmbench/engine/weather.ts#weatherForStateRead` | yes | yes | yes | 30 |
| `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibrated-weather.ts#WET_DRY_MARKOV` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER` | yes | yes | yes | 2 |
| `src/farmbench/engine/calibrated-weather.ts#isWhiplashSequence` | yes | yes | yes | 5 |
| `src/farmbench/catalog/climate.ts#loadClimateCatalog` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/observe-views.ts#buildObservationContext` | yes | yes | yes | 1 |

## Source files cited

- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/engine/agronomy.ts` — present (`quarterlyCropGdd` feeds `growingSeasonShiftDays`)
- `src/farmbench/engine/phenology.ts` — present (`gddForDay` applies the shift)
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/systems.ts` — present (`createClimateSystem` first in standard order)
- `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/facade.ts` — present (no `state.climate` at run creation)
- `src/farmbench/catalog/climate.ts` — present
- `src/farmbench/catalog/data/climate/regimes.json` — present
- `src/farmbench/catalog/loader.ts` — present
- `src/farmbench/tools/registry/advanced-systems.ts` — present
- `src/farmbench/tools/registry/observe.ts`, `observability.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present (`get_climate` absent)
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `docs/reference/scripted-year-baseline.json` — present (artifact)

## lat.md references

All resolved: `lat.md/weather.md`, `lat.md/catalog-domains.md`,
`lat.md/information-programs.md`, `lat.md/tool-domains.md`,
`lat.md/tool-catalog.md`, and root `README.md`.

## Runtime probes

Probes used `createRun({seed, catalog})` + `createSession(run)` + `invokeTool`
(the public dispatcher path), plus direct engine-helper calls. Fixed seeds
`1`, `2`, `3`, `6`, `7`. No live model provider was invoked.

| Probe | Result |
|---|---|
| `get_climate` before first `end_phase` (seed 1) | `{regime:null, history:[], definition:null}` |
| `get_climate` after first `end_phase` (seed 1) | `climate-normal` neutral, severity 0.775, endsYearIndex 1, definition present |
| `get_climate` after first tick (seed 2) | `climate-drought`, precip 0.7, temp +1.5, shift −7, endsYearIndex 2 |
| `get_climate` after first tick (seed 6) | `climate-wet`, precip 1.35, temp −0.5, shift +5, endsYearIndex 2 |
| `get_climate` after first tick (seed 7) | `climate-heat`, precip 0.9, temp +2.5, shift +10, endsYearIndex 0 |
| `get_observation` before tick (seed 2) | `forecastBand.regime: normal`, `pWetTomorrow 0.26` (actual year-0 regime is drought) |
| `get_observation` after tick (seed 2) | `forecastBand.regime: dry`, `pWetTomorrow 0.169` |
| `get_observation` after tick (seed 1) | `climate.regime` = climate-normal neutral; `forecastBand.regime: normal` |
| `get_climate` input schema (`exportToolSchemas`) | `days, fromDay, limit, mode, toDay, yearIndex, zone_id` (unread generic fallback) |
| Annual weather per regime (seed 1) | precip 875.6 / 403.7 / 1522.7 / 519.3 / 1071.3 mm (neutral/drought/wet/heat/cool) |
| Annual ET0 per regime (seed 1) | 1617.6 mm for **all five** regimes |
| Mean tMax per regime (seed 1) | 16.77 / 18.27 / 16.27 / 19.27 / 14.77 °C |
| `gddForDay` shift (10,5,25,30) | 7.5 → 6.975 (−7 d) / 8.25 (+10 d) |
| Whiplash suppression (seed 2 y2, history wet,drought) | `neutral` (`regimeId climate-neutral`) |
| No-whiplash control (history neutral,drought) | `wet` kept |
| Year-0 regime distribution, 5000 seeds | neutral 0.632, drought 0.131, wet 0.103, heat 0.074, cool 0.061 (catalog sum 0.90) |
| `weatherYearFor` callers in `src/`, `tests/`, `scripts/` | 0 (declaration only) |
| `climateRegimeSequence` callers in `src/` | 0 (tests only) |
| Tools matching climate/regime (`exportToolSchemas`) | `get_climate`, `get_field_microclimate`, `set_field_microclimate` |
| 365-day scripted reference, seeds 1–3 | 0 harvested crop lots, negative profit (artifact) |
| `multi-year-climate-regime-farmer` lens | generic cropLens 170 vs 60 yield patch (source + artifact delta +1,760,000c seed 3) |

## Summary

- Anchors checked: 18; missing: 0; zero-caller anchors: 2 (`weatherYearFor`, `climateRegimeSequence`)
- lat.md references unresolved: 0
- Full 365-day tool-driven dispatcher season: not executed in this pass
  (dispatcher cost ~14 s per 20 calls); committed reference artifact used
- No files under `src/`, tests, catalogs, config or `lat.md/` were modified
  during the 2026-12-28 audit pass.

## Implementation verification (2026-12-30)

Targeted commands and results (no full test suite, no golden/reference
regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/multi-year-climate-regime.test.ts` | **11 pass, 0 fail** (92 expect calls) — covers F-01 through F-12 |
| `bun test tests/unit/engine/weather-calibrated-live.test.ts tests/unit/engine/enh-slice-18.test.ts` | **18 pass, 0 fail** |
| `bun test tests/unit/engine/enh-weather-calibration.test.ts` | **18 pass, 0 fail** |
| `bun test tests/unit/tools/read-tool-arg-parity.test.ts` | **2 pass, 0 fail** |
| `bun scripts/check-ignored-args.ts --report` | `get_climate` clean (no unclassified declared args) |
| `bunx biome check <touched files>` | Our formatting fixed; remaining warnings/error are pre-existing lines in `advanced-systems.ts`/`observe-views.ts` |
| `bun test tests/unit/engine/a3-seed-rates.test.ts tests/unit/runner/advanced-systems-status-tools.test.ts tests/unit/engine/dryland-water-stress-readiness.test.ts tests/unit/engine/drought-heat-bloom-fixes.test.ts` | 32 pass, 1 unrelated fail (`CAMPAIGN_ALREADY_ARMED` in `createRun` campaign arming; unrelated to climate) |
| `bun test tests/unit/engine/agronomy-environment-depth.test.ts tests/unit/engine/c2-wiring.test.ts tests/unit/engine/heat-dome-fixes.test.ts` | 46 pass, 4 unrelated fails (zone prescription, flowering heat, tile blowout, planter depth) |

Runtime checks after the implementation pass (fixed seed `seed-2`, catalog
neutral 0.60):

| Check | Result |
|---|---|
| `get_climate` before first tick | `drought`, `climate-drought`, definition present, `outlook.expectedRemainingYears = 2`, `planning.waterDemand = elevated`, `effectiveShifts.et0Multiplier = 1.16375` |
| `get_observation` before first tick | `climate.regime.kind = drought`, `effectiveShifts` present, `climate.enablingTool = get_climate`, `weather.forecastBand.enablingTool = get_climate` |
| ET0 by persisted regime (seed 1, full year) | neutral 1616.0 mm, drought 2024.1 mm, wet 1454.4 mm, heat 2102.3 mm, cool 1374.4 mm |
| Whiplash suppression | `neutral` with catalog id `climate-normal` and neutral duration band |
| Catalog `annual_probability` | sum = 1.0 (neutral 0.60 declared residual); invalid sum throws from `parseClimateCatalog` |

New/updated files:

- `src/farmbench/engine/weather.ts` — ET0 regime multiplier, whiplash neutral
  id/duration, duration-aware `climateRegimeSequence`, optional climate/catalog
  on `weatherYear`, catalog weight normalization, dead `weatherYearFor` removed.
- `src/farmbench/catalog/climate.ts`, `src/farmbench/catalog/data/climate/regimes.json`
  — probability sum validation and explicit neutral residual.
- `src/farmbench/engine/facade.ts` — day-1 `state.climate` seeding (already in
  tree; verified).
- `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe.ts`
  — catalog threading, effective shifts, `enablingTool` hints.
- `src/farmbench/tools/registry/advanced-systems.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts` — closed schema, honored
  args, outlook/planning/effective-shift readout.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — regime-driven
  counterfactual lens.
- `src/farmbench/runner/scripted.ts` — `climateTimeline` in `ScriptedRunResult`.
- `tests/unit/engine/multi-year-climate-regime.test.ts` — new targeted
  regression suite.
- `docs/reference/climate-regime-multi-year-baseline.json` — committed
  multi-year fixed-seed timeline.
