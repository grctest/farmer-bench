# Multi-year climate-regime farmer - agentic readiness audit

Fresh source-only audit of the catalog-backed multi-year regime system against current
`src/farmbench`, for prompt `prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md`.

**Verdict: PASS WITH GAPS.** The regime is real and catalog-backed in year zero, persists across
years with bounded history, is whiplash-suppressed, and reaches daily temperature, rain, humidity,
solar, wind, wet-day frequency and GDD through one resolver. What is missing is the agent's ability
to use it: no planning surface consumes the regime, the published multi-year helpers have no
production caller, whiplash suppression collapses heat into dry and cool into wet, and the catalog
probabilities sum to 0.90 without a loader check.

Runtime behavior was **not re-probed**: no app, dispatcher probe, test suite or model provider was
run. Claims are **source-verified** (`file#symbol`, with line numbers) or **committed-artifact**
(`docs/reference/scripted-year-baseline.json`, `src/farmbench/catalog/data/climate/regimes.json`).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Regime visible via `get_climate`/observation; no outlook or catalog definition in observation |
| 2. Regime selection | [02-regime-selection.md](02-regime-selection.md) | Catalog-backed per-year draw; realized bands drift because probabilities sum to 0.90 |
| 3. Persistence | [03-persistence.md](03-persistence.md) | Multi-year durations, bounded history, whiplash suppression; heat/cool identity lost |
| 4. Weather application | [04-weather-application.md](04-weather-application.md) | Regime shifts temp/rain/ET/solar/wind/humidity and wet-day odds |
| 5. Advanced tools | [05-advanced-tools.md](05-advanced-tools.md) | Read-only `get_climate`; no regime controls or outlook |
| 6. Planning response | [06-planning-response.md](06-planning-response.md) | No crop/planting surface consumes the regime |
| 7. Profit | [07-profit.md](07-profit.md) | Mechanically consequential; reference lens is a proxy and does not exercise regimes |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md).

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 3 |

Top items: no agent planning tool consumes the regime (C-01); `weatherYearFor`/`weatherYear`/
`climateRegimeSequence` have no production caller (C-02); whiplash suppression loses heat/cool
identity (C-03); catalog probabilities sum to 0.90 and the loader accepts it (C-04); the multi-year
reference lens is a synthetic yield patch that never exercises a regime sequence (C-07); a
suppressed regime carries a non-catalog regime id (C-08).

## What changed since the matching audit

The prompt notes say the M6 season-shift claim is resolved in the live thermal path and that the
catalog shape assertion is now callable. Both reproduce: `growingSeasonShiftDays` reaches GDD in
`agronomy.ts`/`phenology.ts`, and `createClimateSystem` calls
`assertClimateRegimeShapeMatchesCatalog` (`weather.ts:1297-1299`). C-01 through C-06 still
reproduce and keep their ids (the issue registry references them); C-07 and C-08 are new.

The prompt's remaining caveat - "`weatherYearFor` has no production caller; whiplash still ignores
heat/cool and no planning tool exists" - reproduces in all three parts and is covered by C-02, C-03
and C-01.
