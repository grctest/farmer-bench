# Verification — grape vineyard block

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Context reused: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/environmental-systems.md` plus the perennial engine/tool sources. Seeds and the 730-day horizon are declarations, not executed runs.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `grape` is a perennial profile, not a catalog crop | Pass | `PERENNIAL_PROFILES`, `isPerennialCropId`; `CROP_IDS` |
| Facts 700 chill, dormant 345–60, thin 110–170, bearing 3, biennial 0.07, load 70, 2.2M¢/ac, 28,000/26,000¢/ac, 8,000 lb at 80¢ | Pass | `PERENNIAL_PROFILES.grape` |
| Establishment capital once + `PERENNIAL-<fieldId>` | Pass | `establishBlock` |
| Wrap-aware prune season and once-per-season guard | Pass | `careSeasonStartYear`, `pruneBlock` |
| Missed prune/overload penalties | Pass | `perennialBlockFactor` |
| Thin improves bearing | Fail (GR-01) | no below-target benefit |
| Injury persists; paid prune clears | Pass | `winterInjuryStampedField`, `pruneBlock` |
| Disease accrues in life | Fail (GR-03) | no caller |
| Advisory rows neutral | Fail (GR-04) | `recordBlockYield` slice |
| Harvest once/year, unique lot, skipped backfill | Pass | `harvestBlock`, `backfillSkippedYears` |
| Refusal/disposal/lien/unit guards | Pass | `sellPerennialFruitLot`, `disposePerennialFruitLot` |
| Removal salvage | Pass | `removeBlock` |
| Owner-hour cap | Pass when wellbeing exists | `perennialCapacityGate` |

## Replay and year-boundary assertions

- Same-year re-harvest is refused by the field mark and lot id; a re-established block cannot harvest twice.
- Re-removal refuses `NO_PERENNIAL_BLOCK`.
- Day-365 rollover changes only the clock; block, resale, history and marks persist; skipped bearing years are backfilled.

## Explicit non-re-probed statements

- Dispatcher success of each perennial tool is source-traced only.
- Bearing trajectories, seeded noise and structure wear were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
