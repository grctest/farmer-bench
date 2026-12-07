# Causal-chain matrix — `winter_wheat`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum autumn plant Sep 1–20, adequate chill, harvest Jul 5–20 year 1 | Stand + chill counter | Vernalizes, flowers, matures | Rotation residue | Stand crosses Day 365 | None | Field status | Grain + straw lots | Ledger + NAV once | source-verified |
| Neglected | Never harvest | Mature stand persists | Misses the single year-1 window | Blocks replant | Stand survives boundary | Free terminate | No wheat unharvested alert | **Permanently unharvestable after year 1** | No writedown on terminate | source-verified (`registry-work-order-harvest.ts:334-343`) |
| Delayed | Late planting Oct 5 | Late tier penalty | Less chill/tillering | Next crop | Stand | Replant | Window warning | Lower yield | `calibratedPlantingYieldFactor` | source-verified (`timing-curves.ts:381-389`) |
| Severe | Warm autumn, chill unmet | Stage held `vegetative` (`phenology.ts:603-611`) | No flowering/grain | n/a | Chill hours persist | Wait | Vernalization progress | No grain minted | n/a | source-verified |
| Cross-entity | Frost/winterkill on thin stand | Kill gate / failed stand | Replant debt | Seedbank | Failed stand persists | Replant | Frost alert | Near-zero | Seed cost | source-verified (`agronomy.ts:1842-1856`) |
| Disease | Miss Feekes 10.5.1 spray | Disease pressure rises | DON risk, sample grade | Neighbour fields | Lot DON | Spray/dry | Alert | Discounted/refused | `mycotoxinRiskIndex` | source-verified |
| Year-boundary | Snapshot before/after Day 365 | No reset of stage/chill | No duplicate ledger | n/a | Stand + ledger persist | n/a | n/a | n/a | Invariants hold | source-verified (`crop-completion.ts:1773-1852`) |
| Bypass | Phantom straw/grain from failed stand | None: no stand → no lot | n/a | n/a | n/a | n/a | n/a | Harvest requires stand | n/a | source-verified (`registry-work-order-harvest.ts:266-280`) |
| Recovery | Timely spray + drying | Bounded paid | Grade preserved | n/a | Lot condition | Paid | Alert resolves | Normal ticket | Ledger once | source-verified |

## Identity record

| Dimension | Value |
|---|---|
| Field id | opening field |
| `cropStand.cropId` | `winter_wheat` |
| `vernalizationHours` | persisted counter, 0 at planting, +24×(1 or 0.15)/night |
| Grain lot `cropId` | `winter_wheat` |
| Straw lot | `straw-bedding` (separate inventory item) |
