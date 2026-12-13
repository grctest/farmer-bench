# Verification — strawberry planting block

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Context reused: `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md`, `lat.md/environmental-systems.md` plus the perennial engine/tool sources. Seeds and the 730-day horizon are declarations, not executed runs.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `strawberry` is a perennial profile, not a catalog crop | Pass | `PERENNIAL_PROFILES`, `isPerennialCropId`; `CROP_IDS` |
| Facts 400 chill, dormant 340–60, thin 90–150, bearing 1, biennial 0.05, load 75, 600,000¢/ac, 12,000/18,000¢/ac, 14,000 lb at 110¢ | Pass | `PERENNIAL_PROFILES.strawberry` |
| Provisional tag and constant id | Pass | `FAST_BEARING_PERENNIAL_PROVISIONAL`; `perennial-fast-bearing-yield-price` |
| Haircut applied to lot value and not removable | Pass | `harvestBlock`; `sellPerennialFruitLot` |
| Haircut is a calibrated band | Fail, low (ST-05) | flat `tolerancePct: 50` from a plan estimate |
| Establishment capital once + structure | Pass | `establishBlock` |
| Wrap-aware prune season, once-per-season | Pass | `careSeasonStartYear`, `pruneBlock` |
| Missed prune/overload penalties | Pass | `perennialBlockFactor` |
| Thin improves bearing | Fail (ST-01) | no below-target benefit |
| Injury persists; prune clears | Pass | `winterInjuryStampedField`, `pruneBlock` |
| Disease accrues in life | Fail (ST-03) | no caller |
| Advisory rows neutral | Fail (ST-04) | `recordBlockYield` slice |
| Harvest once/year, unique lot, skipped backfill | Pass | `harvestBlock`, `backfillSkippedYears` |
| Refusal/disposal/lien/unit guards | Pass | `sellPerennialFruitLot` |
| Removal salvage | Pass | `removeBlock` |
| Owner-hour cap | Pass when wellbeing exists | `perennialCapacityGate` |

## Replay and year-boundary assertions

- Same-year re-harvest refused by field mark and lot id; re-established block cannot harvest twice.
- Re-removal refuses `NO_PERENNIAL_BLOCK`.
- Day-365 rollover changes only the clock; block, resale, history, marks and the provisional constant id persist; skipped years are backfilled.

## Explicit non-re-probed statements

- Dispatcher success is source-traced only.
- First-year yield, quality and haircut trajectories were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
