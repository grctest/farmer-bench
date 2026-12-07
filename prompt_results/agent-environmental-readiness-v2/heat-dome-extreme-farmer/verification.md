# Verification

What was checked for the heat-dome lens, and what was not.

## Method

- Static inspection only: read the design docs (`lat.md/weather.md`,
  `lat.md/events-markets.md`, `lat.md/validity.md`) and the cited source
  symbols in `src/farmbench/engine` and `src/farmbench/tools`.
- Symbol-by-symbol cross-check between the trigger/impact writers and their
  readers using repository-wide text search (`grep`) restricted to
  `src/farmbench`.
- **No code was executed.** The audit environment for this run forbids shell
  execution, so no seed was played, no test was run and no live model provider
  was invoked. Findings are therefore static claims about reachability and
  wiring, not observed run outcomes.

## What was confirmed

- `HEAT_DOME_REQUIRED_HOT_DAYS = 1` at `events.ts:531`, read by `events.ts:787`
  and `agronomy.ts:1816, 1906`.
- The declared extreme (35 °C × 5 July days) is marked `aspirational` and its
  live trigger is the 32 °C × 1-day streak (`calibrated-weather.ts:350-362`,
  `extremeTriggerBasis`).
- `tMaxUpliftC` has writers and one tool reader but no weather reader.
- `heatDomeArmedForYear` is called with different pack fallbacks in
  `observe-views.ts:1700` versus `events.ts:759` / `registry/events.ts:117`.
- The heat-dome trigger branch has no active-event guard.

## What could not be verified statically

- The actual realised annual frequency over `--seed 1` (needs a played season).
- Whether the flowering heat-kill or the dome band dominates NAV loss in a
  seeded year (needs a counterfactual run).
- Whether the per-day loss reaches final bushels at exactly the expected
  factor through `advanceFieldCrop` (needs a yield trace).

## Recommended checks before relying on the fixes

1. Play a fixed seed (`--seed 1`) for 365 days and record every `heat_dome`
   event id; expect exactly one active dome per hot spell after H-02.
2. Assert `get_weather`'s `heatDome.armed` equals `get_extreme_outlook`'s
   `armedThisYear` for the same state (H-04).
3. Compare a flowering stand's `thermalQuality` on a low- vs high-severity dome
   and confirm they differ (H-06).
