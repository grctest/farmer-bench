# Forecast-skill-auditor farmer — audit index

Source-verified audit of the **forecast-interval and skill-scoring slice** of FarmBench, run against the current codebase at `/workspace/farmer-bench`. The question is narrow: do the documented forecast/calibration guarantees work end-to-end through the public tool surface and a 365-day season — including **price forecasts** — or are they advisory/cosmetic?

## Method and constraints

- **Docs first, only non-test `lat.md` docs plus root `README.md`**, per the prompt. Focus docs: `lat.md/weather.md#Forecasts`, `lat.md/marketing-channels.md#Marketing plans`, `lat.md/information-programs.md#Advice and rumours`, `lat.md/tool-catalog.md`, `lat.md/public-api.md`, `lat.md/invariants.md`, `lat.md/runner-scripts.md`, `lat.md/scoring.md`, `lat.md/README` index (`lat.md/lat.md`).
- **Persona adopted**: an agent playing a 365-day season through tool calls with a fixed seed (`--seed 1`), reading forecast bands, submitting weather and price forecasts, and checking calibration at settlement.
- **No tests were run** (operator forbids `bun test`/harnesses). **No fixed-seed dispatcher probe was run**: runtime behavior was **not re-probed**; all conclusions rest on static file/symbol evidence and live-caller chains. **No live model/LLM API was invoked.** No source, test, catalog, config or lat.md file was modified.
- A prior report in this folder was treated as a **historical lead only**; every claim was re-derived from current source. Its disposition is recorded in `findings-and-fixes.md#Resolved since prior audit`.

## Documents (one per operational stage)

| Stage | File | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Mostly works — submission schema **hides `p10`/`p90`** |
| 2. Weather interval | [02-weather-interval.md](02-weather-interval.md) | Works — real, consumed bands; truth basis inconsistent across callers |
| 3. Interval type | [03-interval-type.md](03-interval-type.md) | Works at runtime; `variable` optional / dropped when coarsened |
| 4. Variable scope | [04-variable-scope.md](04-variable-scope.md) | Price included in the live union; duplicate type name remains |
| 5. Submission | [05-submission.md](05-submission.md) | Price forecast **submittable and scoreable**; intervals are not |
| 6. Calibration report | [06-calibration-report.md](06-calibration-report.md) | Scores all promised variables, but **regime not threaded** |
| 7. Decision effect | [07-decision-effect.md](07-decision-effect.md) | Engine forecast affects work orders; submitted forecast is measurement-only |
| 8. Evidence & settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Live on-the-fly scoring; **persisted resolution seam is dead** |

## Summary of findings

See [findings-and-fixes.md](findings-and-fixes.md). Headline results:

1. **HIGH** — The public provider schema and closed dispatch validation for `submit_forecast` omit `p10`/`p90`, so an AI agent cannot submit its own interval bounds; interval-coverage scoring is inert in a normal run.
2. **HIGH** — Weather forecast calibration scores against a truth basis that is not the run's persisted climate regime (no live caller passes `climate`/catalog), and the observation's published bands use yet another basis.
3. **MEDIUM** — The persisted forecast "resolution" fields are never written, so `get_observation`'s `resolved`/`error`/`intervalHit` view is permanently empty.

**Suspected seam verdict:** NOT confirmed. A price forecast cannot be scored without a realized market close: the live path requires a crop subject with a positive quote, uses the price-inclusive union, resolves only recorded closes (no replay fallback), and 3650-day close history covers the horizon.
