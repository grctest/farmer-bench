# Verification — peach orchard block

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Context reused: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/environmental-systems.md` plus the perennial engine/tool sources. Seeds and the 730-day horizon are declarations, not executed runs.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `peach` is a perennial profile, not a catalog crop | Pass | `PERENNIAL_PROFILES`, `isPerennialCropId`; `CROP_IDS` |
| Facts 800 chill, dormant 350–60, thin 90–150, bearing 3, biennial 0.12, load 60, 1.5M¢/ac, 22,000/30,000¢/ac, 15,000 lb at 50¢ | Pass | `PERENNIAL_PROFILES.peach` |
| Establishment capital once + structure | Pass | `establishBlock` |
| Wrap-aware prune season, once-per-season | Pass | `careSeasonStartYear`, `pruneBlock` |
| Missed prune/overload penalties | Pass | `perennialBlockFactor` |
| Thin improves bearing | Fail (PE-01) | no below-target benefit |
| Injury persists; prune clears | Pass | `winterInjuryStampedField`, `pruneBlock` |
| Disease accrues in life | Fail (PE-03) | no caller |
| Advisory rows neutral | Fail (PE-04) | `recordBlockYield` slice |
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
- Bearing trajectories, seeded noise and structure wear were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
