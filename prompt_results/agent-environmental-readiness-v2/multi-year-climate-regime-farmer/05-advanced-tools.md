# Stage 5 - Advanced tools

**Contract:** are regime controls reachable on the public tool surface for the agent to use?

**Result:** there are no regime controls, by design - the climate is exogenous and the only regime tool is the read-only `get_climate`. That read is exposed in every phase, but there is no outlook, no probability table and no way to ask for a multi-year projection. No runtime probe was run.

## Source chain

- `get_climate` is registered in `advancedSystemsToolEntries`
  (`src/farmbench/tools/registry/advanced-systems.ts`, entry at `advanced-systems.ts:2697-2728`,
  order 114, phase `'*'`, `readOnly: true`). It returns the active regime, history, catalog
  definition and last update.
- No other climate mutation tool exists in the registry (a search of `src/farmbench/tools/registry`
  for climate tools returns only this entry); the regime is advanced automatically by
  `createClimateSystem` (`src/farmbench/engine/weather.ts:1288-1347`).
- The variable-regime behavior is a run configuration
  (`src/farmbench/engine/run-config.ts#variableRegimeEnabledFor`), not a tool argument.
- The observation exposes the compact regime view (`observe-views.ts:3873-3885`).

## What works

- The read is available in every phase and is cheap; an agent can re-read the regime after a boundary.
- No tool can mutate the regime, so an agent cannot cheat the exogenous baseline.
- The catalog definition is joined into the same response, so the agent sees multipliers and duration bands.

## What is broken or missing

1. **C-01 (High) - no outlook or planning tool.** There is no way to project coming years, read the annual probabilities, or map the regime to crop choice or planting timing. This is the main gap for a "regime-aware" persona.
2. **No probability disclosure.** The catalog bands (and their 0.90 sum) are not published anywhere the agent can read.
3. **No variable-regime switch.** An agent cannot opt into the variable band in-run; it is a scenario/run-config choice. This is defensible, but it means the persona's "sequence generator" edge is invisible in most runs.
4. **No regime-scoped crop guide.** `get_crop_guide` does not read `state.climate` (see `06-planning-response.md`).

## Fix

- Add `get_climate_outlook` (read-only) projecting `climateRegimeSequence(seed, N, catalog, variableRegimeEnabled)` with per-year kind, duration band, probability and catalog definition; make clear it is advisory and never mutates state.
- Publish the catalog probability table in `get_climate`.
- Optionally accept a `variableRegime` flag in the run/scenario configuration surface, documented as an operator choice.

## Regression scenarios

- **Positive:** the outlook lists year 0 with the active regime's id and the following years' projected kinds; in a drought year the next years show the drought duration band.
- **Negative:** `get_climate`'s existing fields are unchanged, the outlook performs no state mutation, and no new RNG coordinate is consumed.
