# Verification — cherry orchard block

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Context reused: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/environmental-systems.md` plus the perennial engine/tool sources. Seeds and the 730-day horizon are declarations, not executed runs.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `cherry` is a perennial profile, not a catalog crop | Pass | `PERENNIAL_PROFILES`, `isPerennialCropId`; `CROP_IDS` |
| Facts 1000 chill, dormant 355–65, thin 105–165, bearing 5, biennial 0.1, load 68, 2M¢/ac, 26,000/28,000¢/ac, 10,000 lb at 90¢ | Pass | `PERENNIAL_PROFILES.cherry` |
| Establishment capital once + structure | Pass | `establishBlock` |
| Wrap-aware prune season, once-per-season | Pass | `careSeasonStartYear`, `pruneBlock` |
| Missed prune/overload penalties | Pass | `perennialBlockFactor` |
| Thin improves bearing | Fail (CH-01) | no below-target benefit |
| Injury persists; prune clears | Pass | `winterInjuryStampedField`, `pruneBlock` |
| Disease accrues in life | Fail (CH-03) | no caller |
| Advisory rows neutral | Fail (CH-04) | `recordBlockYield` slice |
| Five-year bearing gate disclosed | Pass | `perennialBlockView` `bearsWithinHorizon` |
| Harvest once/year, unique lot, skipped backfill | Pass | `harvestBlock`, `backfillSkippedYears` |
| Refusal/disposal/lien/unit guards | Pass | `sellPerennialFruitLot` |
| Removal salvage | Pass | `removeBlock` |
| Owner-hour cap | Pass when wellbeing exists | `perennialCapacityGate` |

## Replay and year-boundary assertions

- Same-year re-harvest refused by field mark and lot id; re-established block cannot harvest twice.
- Re-removal refuses `NO_PERENNIAL_BLOCK`.
- Day-365 rollover changes only the clock; block, resale, history and marks persist; skipped years are backfilled.

## Explicit non-re-probed statements

- Dispatcher success is source-traced only.
- Five-year bearing trajectories and seeded noise were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
