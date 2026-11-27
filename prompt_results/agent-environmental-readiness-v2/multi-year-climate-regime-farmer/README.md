# Audit: The multi-year-climate-regime farmer

## Verdict

**Partially ready.** Climate regimes are genuinely catalog-backed, seeded, persistent across years, whiplash-suppressed in the live climate system, and they shift daily weather and thermal time. The weak points are API coherence and agent control: `weatherYear()` ignores regimes entirely, the prompt-cited `climateRegimeSequence()` has **no live caller**, the public surface exposes only a read tool (`get_climate`) with a stale "neutral year zero" description, and the published profit evidence is a declarative yield patch rather than a season played under regimes.

- **Lens:** catalog-backed multi-year wet/dry/heat/cool regimes and whiplash suppression shifting the season baseline.
- **Method:** source-first. Read root `README.md` and the non-test `lat.md/` docs, then traced every cited symbol in `src/`. **Runtime-probed: none** (`bun` not installed). All claims are **source-verified** code traces.
- **Scope:** regime baselines and sequence generation; individual extremes, irrigation hardware and marketing excluded except where a regime changes them.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works (with stale description) |
| 2. Regime selection | [stage-2-regime-selection.md](stage-2-regime-selection.md) | Works |
| 3. Persistence | [stage-3-persistence.md](stage-3-persistence.md) | Works (with dead helper) |
| 4. Weather application | [stage-4-weather-application.md](stage-4-weather-application.md) | Works (`weatherYear` exception) |
| 5. Advanced tools | [stage-5-advanced-tools.md](stage-5-advanced-tools.md) | Partial |
| 6. Planning response | [stage-6-planning-response.md](stage-6-planning-response.md) | Weak |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/weather#Climate regimes`, `lat.md/catalog-domains`, `lat.md/information-programs`, `lat.md/tool-domains`, `lat.md/tool-catalog`.
- Engine: `src/farmbench/engine/weather.ts#climateRegimeForYear` (:837), `#advanceClimateState` (:1011), `#createClimateSystem` (:1065), `#applyClimateRegime` (:1104), `#weatherForRunDay` (:1586); `src/farmbench/engine/calibrated-weather.ts#coherentRegimeSequence` (:112), `#WET_DRY_MARKOV` (:139); `src/farmbench/catalog/climate.ts#loadClimateCatalog` (:9).
- Tools: `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (:1918) and `climateTool` (:1791-1822).

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
