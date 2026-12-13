# Verification — ornamental sunflower

## Method

Source-only. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run (RULES.md). Batch context reused: `lat.md/flowers.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/scoring.md` plus the flower engine/tool sources cited per claim. Seeds 1/2/3 and the 730-day horizon are run-identity declarations, not executed.

## Source-derived checks

| Check | Result | Evidence |
|---|---|---|
| `sunflower_flowers` is a flower crop, 3 cuts, 720 °C·d/base 6.7/upper 38, 5,400 bunch/ac, 900¢/bunch | Pass | `sunflower_flowers.json`; `schemas.ts#FLOWER_CROP_IDS` |
| Never conflated with oilseed `sunflower` (lb) | Pass | `flower-contract.ts#isFlowerCropId`; `flower-contract.ts` closed set |
| 8 stems and 1.2 lb per bunch | Pass | `FLOWER_STEMS_PER_BUNCH`, `FLOWER_NET_WEIGHT_LB_PER_BUNCH` |
| `fs25_boosted` pollination reaches stand quality | Pass | `bees.ts#CROP_POLLINATION` → `canonicalPollinationFactor` |
| Sclerotinia host membership | Pass (group) / Fail (interval) | `ROTATION_PATHOGEN_HOST_GROUPS`; `ROTATION_INTERVAL_YEARS` (OS-05) |
| Grade state-derived and ordered | Pass | `flowerHarvestGrade`; `GRADE_DISCOUNTS` |
| Warm/dry hold decays monotonically | Pass | `advanceFlowerQuality` |
| Cooler gates | Pass | `flowerCoolingGate`, `flowerCoolerCapacityGate` |
| Cull excluded from florist money | Pass | `settleFloristDemand`; `channelAcceptsGrade` |
| Demand cap and once-per-day settlement | Pass | `floristDemandCapBunches`, `onceKey` |
| One-year stand expires at year boundary | Fail (OS-01) | `advanceFieldCrop` perennial-only expiry |
| Cut labour/PPE/shift cap enforced | Fail (OS-02) | `postFlowerCutLabour` reason ignored |
| Remainder preserved after partial settlement | Fail (OS-03) | leftover stamped cull |
| Frost hardiness single authority | Fail (OS-04) | 2 °C vs 0 °C |
| Cut-window deadline observable | Fail, low (OS-06) | no notice |

## Replay and year-boundary assertions

- Cut labour replay is blocked by `flowerCutPostingKey(cropId, yearIndex, cut, scope)`.
- Settlement replay is blocked by the persisted `${yearIndex}:${cropId}:${day}` row; `flowerDemandRolloverSnapshot` pins keys and counters across the year.
- At day 365 the cut counter resets for the new year while cull grade, vase life, settlements and cooler stamps persist; the one-year stand is not expired (OS-01).

## Explicit non-re-probed statements

- Dispatcher success of `harvest_crop`, `hold_flowers`, `settle_florist_demand`, `dispose_florist_lot` is source-traced only.
- Three-cut yield paths and vase-life decay were not simulated.
- No authorized fixed-seed probe was available; no `runtime-probed` claim is made.
