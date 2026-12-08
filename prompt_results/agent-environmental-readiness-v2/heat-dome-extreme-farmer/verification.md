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

## Enhancement pass

Re-verified against the current tree (static inspection only; no seed was
played, no test run, no model provider invoked; runtime not re-probed):

- All ten original findings reproduce. `HEAT_DOME_REQUIRED_HOT_DAYS = 1`
  (`events.ts:531`), the unguarded nightly push (`events.ts:783-806`), dead
  `tMaxUpliftC` (writers `events.ts:391,849-853,898`; only reader
  `registry/events.ts:153-155`), the `?? []` pack fallback
  (`observe-views.ts:1700-1706`), the dome-independent flower kill
  (`agronomy.ts:1902-1913`), the fixed `impactBandMidpoint`
  (`agronomy.ts:1570`), `triggered = dome !== undefined`
  (`registry/events.ts:121-124`), the un-multiplied arm probability
  (`events.ts:768-773`), the opt-in July gate (`events.ts:810-816`,
  `run-config.ts:318-320`) and the duplicated 1/6 values
  (`events.json:170` vs `calibrated-weather.ts:352`).
- Corrections: H-06 scope (dome loss is flowering-only; `livestockHeatMortality`
  at `calibrated-weather.ts:355` has no reader) and H-10 (return interval at
  `calibrated-weather.ts:352`, and `0.1667 != 1/6` exactly).
- New: NEW-01 (`heat_dome` skipped in `stagedEventNotices`, `events.ts:313`;
  onset notice has no enabling tool, `events.ts:1055-1067`) and NEW-02
  (`get_extreme_outlook` field mixing, `registry/events.ts:108-155`).
- Cross-report collision re-checked: raising `HEAT_DOME_REQUIRED_HOT_DAYS`
  also moves the flowering heat-kill (`agronomy.ts:1816,1906`), matching
  `_synthesis/02-cross-report-conflicts.md` #1; H-01/H-05 fixes now say to
  split the constant.

Read queries used (grep scoped to `src/farmbench`): `HEAT_DOME_REQUIRED_HOT_DAYS`,
`HEAT_DOME_TRIGGER_TEMP_C`, `tMaxUpliftC`, `heatDomeArmedForYear`,
`heatDomeTriggerBand`, `impactBandMidpoint`, `domeLossPerDay`,
`cornPollinationLossPerDay`, `livestockHeatMortality`, `heat_dome`,
`activeHazardCount`, `shockFrequencyMultiplierFor`, `liveHazardTriggersEnabledFor`.

Evidence classes: 10 source-verified findings, 2 source-verified new findings;
no runtime-probed or historical claims. What could not be verified statically
is unchanged from the original section above (realised annual frequency,
dominant NAV loss channel, exact yield factor) and is marked "runtime not
re-probed".
