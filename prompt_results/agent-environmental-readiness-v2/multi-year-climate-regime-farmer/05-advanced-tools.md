# Stage 5 - Advanced tools

## What works (source-verified)

- `get_climate` is the agent-facing regime read (`advancedSystemsToolEntries`);
  it reports the active regime, history and catalog definition, and
  `get_human_baselines` shares the same group.
- Weather regime effects are visible indirectly through `get_weather_forecast`
  and field status.

## Gaps for an agent

- There is no regime *control* tool (correctly - an agent should not set the
  climate) and no multi-year *outlook* tool either. `climateRegimeSequence` is a
  pure function with no tool, so the persistence and whiplash work the persona is
  supposed to reason about is invisible before it happens (High).
- `weatherYearFor` has no production caller (grep-verified; only tests), so the
  whole-year regime-aware series helper is dead code (Low).

## Fix

Add a read-only `get_climate_outlook` action on the advanced-systems or observe
group that returns the next N years from `climateRegimeSequence` with the
suppression applied and a `basis: advisory-projection` label, and either wire
`weatherYearFor` into the dashboard/forecast tooling or delete it.
