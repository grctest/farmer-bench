# Causal-chain matrix — `soybean`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum plant May 20–Jun 5, timely harvest | Stand created (1200 GDD) | Normal quality | 40 lb N credit to next crop | History row at harvest | None | Field status | Graded lot | Ledger + NAV once | source-verified |
| Neglected | Never harvest | Mature stand, field occupied | Delay losses if harvested later | Blocks replant | Persists across year | Free terminate or late harvest | No soybean unharvested alert | Late harvest allowed | No writedown on terminate | source-verified |
| Delayed | Harvest late | `daysDelayed` > 0 | Shatter/wet loss | Lower grade | Lot condition | Dry/aerate | Wet-bin alert | Discounted | NAV | source-verified |
| Severe | Fast combine + damp bin | Cracked seed, high moisture | Shrink, mould, grade decay | Co-storage mates | Lot risk index | Dry/isolate | Pre-sale risk | Sample grade | `effectiveGradeForLot` | source-verified |
| Cross-entity | Spray insecticide at flowering with hives | Bee hazard quality loss | Reduced pollination | Apiary/neighbour | Stand quality | Avoid spray / move hives | Pollination alert | Lower yield | `canonicalPollinationFactor` | source-verified (`bees.ts:630`) |
| Rotation | Soybean then corn | Soil N credit (`:625-641`) | Better corn fertility | Next crop | Soil N pool | n/a | Rotation status | n/a | Nitrate+ammonium invariant | source-verified |
| Rotation | Consecutive soybean | No second credit (`:621-624`) | Pathogen pressure rises | Next crop | History | Rotate | Rotation warning | n/a | n/a | source-verified |
| Year-boundary | Carry credit and damage | Credit in soil | No reset | Next crop | Soil N persists | n/a | n/a | n/a | No silent healing | source-verified |
| Bypass | Relabel wet/food-grade lot | Grade truth read from lot | Refusal/discount | Every outlet | Lot condition | Dispose | Rejection code | No premium | Ticket | source-verified |

## Identity record

| Dimension | Value |
|---|---|
| Field id | opening field (standard diversified farm) |
| `cropStand.cropId` | `soybean` |
| Lot `cropId`/`productId` | `soybean` (food-grade/High-oleic programme label carried on the lot when used) |
