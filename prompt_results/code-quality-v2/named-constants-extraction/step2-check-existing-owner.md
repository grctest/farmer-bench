# Step 2 — Check for an existing owner

Before naming anything, each candidate was searched against existing constants and `lat.md/` prose. An existing owner wins; duplicate creation is a finding, not a fix.

## Existing owners (source-verified)

| Rule | Existing constant | Location | Authority |
|---|---|---|---|
| Crop-year length | `DAYS_PER_CROP_YEAR` | `src/farmbench/core/calendar.ts:12` = `365` | `lat.md/core-primitives.md:37-39`: frozen, changing invalidates golden hashes |
| Phases per day / ticks per year | `PHASES_PER_DAY` (:21), `TICKS_PER_CROP_YEAR` (:30) | `core/calendar.ts` | `lat.md/glossary.md:9-13` |
| Canonical system order | `CANONICAL_SYSTEM_ORDER` | `engine/tick.ts:26` | `lat.md/design-decisions.md#Comparability contracts` |
| Phase windows / round budgets | `PHASE_WINDOWS` | `engine/clock.ts:20` | `lat.md/simulation.md` |
| RNG streams | `RNG_STREAMS` | `core/rng.ts:7` | `lat.md/design-decisions.md#Determinism first` |
| Protocol error codes | `ERROR_CODES` | `core/errors.ts:22` (39 codes) | `lat.md/error-model.md:15` |
| Tool result codes | `CANONICAL_TOOL_ERROR_CODES` | `tools/tool-codes.ts:31` | `lat.md/error-model.md:21` |
| CLI seed flag limit | `RUN_SPECS` `stringFlag('--seed', 'seed', 128, …)` | `cli/commands/run.ts:13-17` | CLI flag authority; **smoke.ts does not use it** |
| Provisional catalog values | `catalog/provisional.ts#provisional` | :26 | `CONTRIBUTING.md:62-64`: keep `estimate`/`low` provenance |

## Confirmed silent divergence

`catalog/crops.ts:265` and `engine/agronomy.ts:488` both use a literal `365` for the crop-year stride while `core/calendar.ts:12` owns `DAYS_PER_CROP_YEAR = 365`. `cli/commands/smoke.ts:17` repeats the `128` seed cap declared in `cli/commands/run.ts:13-17`; the two flags currently agree, but nothing enforces that.

## No existing owner found for

21-day spray-drift re-entry window (`engine/agronomy.ts:488`), 24 h/day owner-operator cap (`catalog/labour.ts:50`), 40-acre starting-lease anchor (`catalog/loader.ts:503`), 200% yield-potential ceiling (`catalog/loader.ts:674`), 66.5° latitude guard (`engine/agronomy.ts:645`). These need new module-local constants; none should be relocated across an architecture boundary.
