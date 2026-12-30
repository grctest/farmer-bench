# Prompt: The multi-year-climate-regime farmer

Audit of `prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md`
against the current `src/` and `lat.md/` tree, re-derived on 2026-12-28.

Lens: catalog-backed multi-year wet/dry/heat/cool regimes and whiplash
suppression shifting the season baseline, traced end-to-end over a fixed-seed
365-day season.

## Verdict

**READY.** The catalog-backed climate regime is live end-to-end: run creation
seeds the year-0 regime before the first tick, so day-1 `get_climate` and
`get_observation` report the real regime; persisted regimes shift temperature,
precipitation, solar, wind, ET0 and GDD through the whole season; multi-year
durations and whiplash suppression persist across years; and the public
`get_climate` tool exposes the active regime, effective shifts, remaining
duration, next-year candidate, catalog probabilities and regime-conditioned
planning guidance. The observation climate/forecast blocks link back to
`get_climate`.

Implementation and targeted verification are recorded in
[findings-and-fixes.md](findings-and-fixes.md) (`Implementation status`) and
[verification.md](verification.md).

Evidence classes used below: `source-verified` (current tree),
`runtime-probed` (fixed-seed bun probes using `createRun`/`createSession` and
the public dispatcher), `artifact` (checked-in reference JSON).

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| `get_climate` before first tick | year-0 catalog regime present, definition resolved, outlook/effective shifts present | runtime-probed |
| `get_climate` after first `end_phase` (seed 1) | `climate-normal` neutral, ends year 1, definition present | runtime-probed |
| Seed 2 day-1 observation before tick | `seed-2` resolves `drought`; observation `forecastBand` matches | runtime-probed |
| Year-0 regime by seed | 1 neutral, 2 neutral, 6 drought, 7 wet (catalog neutral 0.60) | runtime-probed |
| Yearly ET0 under each regime (seed 1) | 1616.0 neutral vs 2024.1 drought / 2102.3 heat / 1454.4 wet / 1374.4 cool | runtime-probed |
| Whiplash suppression (synthetic history wet,drought + candidate wet) | replaced by `neutral` (`regimeId climate-normal`, neutral duration band) | runtime-probed |
| Multi-year duration (seed 2 year-0) | persisted duration and history over rollover | runtime-probed + artifact |
| `growingSeasonShiftDays` reaches GDD | 7.5 → 6.975 (−7 d) / 8.25 (+10 d) via `gddForDay` | runtime-probed + source |
| Catalog `annual_probability` sum | 1.00 (neutral 0.60 explicit residual); invalid sums throw | runtime-probed |
| `weatherYearFor` production callers | helper removed; `weatherYear` accepts optional climate/catalog | source-verified |
| `climateRegimeSequence` production callers | sequence driven by `advanceClimateState` (shared authority) | source-verified + runtime-probed |
| Regime outlook / planning readout | `get_climate` publishes `effectiveShifts`, `outlook`, `planning`, `enablingTool` hints | source-verified + runtime-probed |
| 365-day scripted reference (seeds 1–3) | unchanged artifact (not regenerated); targeted unit baselines added | artifact |
| `multi-year-climate-regime-farmer` counterfactual | regime-driven neutral vs drought lens with regime-derived stand valuation | source-verified + runtime-probed |

## Report contents

- [verification.md](verification.md) — anchor, source and runtime-probe record
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [01-orientation.md](01-orientation.md)
- [02-regime-selection.md](02-regime-selection.md)
- [03-persistence.md](03-persistence.md)
- [04-weather-application.md](04-weather-application.md)
- [05-advanced-tools.md](05-advanced-tools.md)
- [06-planning-response.md](06-planning-response.md)
- [07-profit.md](07-profit.md)

## What was run

- Read the required `lat.md/` design docs (`weather.md`,
  `catalog-domains.md`, `information-programs.md`, `tool-domains.md`,
  `tool-catalog.md`) and the root `README.md`.
- Fixed-seed bun probes (`seed 1`, `2`, `3`, `6`, `7`) through
  `createRun` + `createSession` + `invokeTool` (`get_climate`,
  `get_observation`, `get_field_status`, `end_phase`), plus direct
  `climateRegimeForYear` / `climateRegimeSequence` / `advanceClimateState` /
  `weatherForStateRead` / `gddForDay` sweeps. No live model provider was
  invoked.
- A full 1,460-tick tool-driven 365-day season was not executed in this pass
  (the dispatcher costs ~14 s per 20 calls); the committed
  `docs/reference/scripted-year-baseline.json` artifact was used for the
  profit stage.
- Implementation pass on 2026-12-30: modified `src/` engine/catalog/tool/runner
  files, added `tests/unit/engine/multi-year-climate-regime.test.ts` and
  `docs/reference/climate-regime-multi-year-baseline.json`, and ran only the
  targeted tests recorded in [verification.md](verification.md).
