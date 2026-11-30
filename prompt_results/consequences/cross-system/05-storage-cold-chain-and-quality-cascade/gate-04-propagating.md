# Gate 04 — Propagating

Gate 4 requires that degradation reaches dryer, cooler, ration, buyer, elevator, donation and standing through real ids.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Bin/dryer | Wet lot reaches bin, dryer bill and elevator ticket | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Cooler | Uncooled flowers degrade via cooler spoilage factor | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor` |
| Ration | Spoiled forage price factor reaches ration and feed sale | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.foragePriceFactor` |
| Processor | Warm/high-SCC milk reaches processor gate | `src/farmbench/engine/dairy-operations.ts#milkGrade` |
| Elevator | Degraded grain grade reaches elevator settlement | `src/farmbench/engine/specialty-contracts.ts#contaminationDowngrade` |
| Donation | Held/unsound lots reach food-bank and neighbour gates | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock` |
| Fish seam | Fish grade reaches observation; one sale-outlet reader is helper-only | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Honey | Held honey reaches bottler and sale block | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Standing | Refusals move buyer and neighbour standing | `src/farmbench/engine/community.ts#adjustNeighbourStanding` |
| NAV | All spreads settle into shared NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partial

Evidence class: source-verified
