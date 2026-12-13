# Verification — annual cut flowers

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Shared batch context: `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md` and the flower engine/tool sources cited per claim. Seeds 1/2/3 and the 730-day horizon are run-identity declarations, not executed runs.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `cut_flowers` is a flower crop with 4 cuts, 650 °C·d per cut, 12,000 bunch/ac, 650¢/bunch | Pass | `cut_flowers.json`; `flower-contract.ts#FLOWER_YIELD_UNIT` |
| Bunch unit and 10 stems / 0.8 lb per bunch | Pass | `FLOWER_STEMS_PER_BUNCH`, `FLOWER_NET_WEIGHT_LB_PER_BUNCH` |
| Cut readiness requires flowering, open window and owed cut | Pass | `flowerHarvestReady`; re-checked in `applyFlowerHarvestCompletion` |
| Grade is state-derived and ordered a/b/c/cull | Pass | `flowerHarvestGrade`; `GRADE_DISCOUNTS` |
| Warm/dry hold accelerates monotone decay | Pass | `advanceFlowerQuality` |
| Caller grade/price/temp ignored on hold | Pass | `holdFlowers` ignored args |
| Cooler serviceability and capacity gates | Pass | `flowerCoolingGate`, `flowerCoolerCapacityGate` |
| Cull excluded from florist settlement; cull channel separate | Pass | `settleFloristDemand`; `markets.json` channels |
| Demand cap and once-per-day settlement | Pass | `floristDemandCapBunches`, `onceKey` |
| One-year stand expires at year boundary | Fail (CF-01) | `advanceFieldCrop` perennial-only expiry |
| Cut labour/PPE/shift cap enforced | Fail (CF-02) | `postFlowerCutLabour` reason ignored |
| Partial settlement preserves unsold remainder | Fail (CF-03) | leftover stamped cull |
| Frost hardiness single authority | Fail (CF-04) | 2 °C vs 0 °C |
| Cut-window deadline observable | Fail, low (CF-05) | no notice |

## Replay and year-boundary assertions

- Cut labour replay: `flowerCutPostingKey(cropId, yearIndex, cut, scope)` means a repeated completion of the same cut cannot double-post.
- Settlement replay: the persisted `${yearIndex}:${cropId}:${day}` row blocks a second same-day settlement; `flowerDemandRolloverSnapshot` pins counters and keys across the year.
- Year boundary: cut counter resets for the new year (`flowerCutCycleForYear`), cull grade, vase life, settlements and cooler stamps persist; a non-final one-year stand is not expired (CF-01).

## Explicit non-re-probed statements

- Dispatcher success of `harvest_crop`, `hold_flowers`, `settle_florist_demand` and `dispose_florist_lot` is source-traced only.
- Four-cut yield trajectories, vase-life decay curves and demand draws were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
