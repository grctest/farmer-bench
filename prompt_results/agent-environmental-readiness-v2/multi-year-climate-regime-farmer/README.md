# 19 - Multi-year-climate-regime farmer

Audit of the catalog-backed multi-year regime lens: do wet/dry/heat/cool
regimes, persistence and whiplash suppression actually shift the season
baseline through the public tool surface?

## Verdict

**Partially functional.**

- **Technical result:** Regimes are catalog-backed and persisted
  (`src/farmbench/engine/weather.ts:973-1014`, `:1130-1186`,
  `src/farmbench/catalog/climate.ts:9-37`), advanced each year by
  `advanceClimateState` (`weather.ts:1193-1251`), and applied to daily weather
  on the live read path through `applyClimateRegimeState`
  (`weather.ts:1871-1925`, `:1946-1990`). Whiplash suppression is real
  (`src/farmbench/engine/calibrated-weather.ts:95-128`). `get_climate` exposes
  the active regime, history and matching catalog definition
  (`src/farmbench/tools/registry/advanced-systems.ts:2359-2390`).
- **Economic result:** Not probed at runtime. The regime does change daily
  temperature, rain, solar and wind, so it is not a cosmetic label, but there
  is no agent control over the regime and no planning/outlook tool beyond the
  read, so the agent cannot act on the multi-year edge beyond reacting.

## Files

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-regime-selection.md](stage-02-regime-selection.md)
- [stage-03-persistence.md](stage-03-persistence.md)
- [stage-04-weather-application.md](stage-04-weather-application.md)
- [stage-05-advanced-tools.md](stage-05-advanced-tools.md)
- [stage-06-planning-response.md](stage-06-planning-response.md)
- [stage-07-profit.md](stage-07-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

seed 1 (prompt example), current ruleset, "standard diversified farm", 365
days. Runtime **not re-probed**; all claims source-verified with grep/read.
