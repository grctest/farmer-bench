# Causal-chain matrix — `corn_early`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Plant Apr 15–May 5, timely harvest | Stand created (1250 GDD) | Normal quality | Rotation | Harvest history | None | Field status | Graded lot | Ledger + NAV once | source-verified |
| Neglected | Never harvest | Mature stand, field occupied | Delay losses on eventual harvest | Blocks replant | Persists across year | Free terminate or late harvest | No hybrid unharvested alert | Late harvest still allowed | No writedown on terminate | source-verified |
| Delayed | Late planting past May 5 | Late tier penalty | Lower planting fitness | Next-crop rotation | Stand | Replant if recommended | Window warning | Lower yield | `calibratedPlantingYieldFactor` | source-verified (`timing-curves.ts:351-359`) |
| Severe/repeated | Thin stand after crusting | `crustLossPct`, emerged population drops | No replant recommendation | n/a | Stand | Manual replant only | **No `REPLANT_TRIGGERS.corn_early`** | Lower yield | n/a | source-verified (`crop-zones.ts:1603-1612`) |
| Cross-entity | Frost at V6/VT | Frost kill gate (`agronomy.ts:1842-1856`) | Quality collapse | Residue/seedbank | Failed stand | Replant | `FROST_RISK` | Near-zero lot | Seed cost posted | source-verified |
| Cross-entity | Heat at flowering | `floweringHeatGroup` maps to corn (`crop-zones.ts:1478-1480`) | Heat loss | n/a | Stage telemetry | n/a | `floweringHotDays` | Lower yield | `floweringHeatYieldFactor` | source-verified |
| Alias check | Bin damp hybrid grain | Handling alias to corn (`drying.ts:108-110`) | Shrink/heating/mycotoxin | Co-storage mates | Lot condition | Dry/isolate | Wet-bin alert | Corn-profile discounts | Ticket | source-verified |
| Year-boundary | Unharvested stand at day 365 | No reset | None from marker | n/a | Stand persists | Free terminate | None | Late harvest | No penalty | source-verified |
| Bypass | Relabel/terminate/replant | Removes stand | No rotation row | Avoids continuous-corn count | n/a | Free | n/a | n/a | No mint | source-verified |

## Alias inventory (live call sites)

| Alias | Site | Verdict |
|---|---|---|
| Grain handling → corn | `drying.ts:108-110`; `crop-completion-harvest.ts:510-514` | Correct, identity kept on lot |
| Water-stress Ky → corn | `yield.ts:226` | Correct |
| Flowering heat → corn | `crop-zones.ts:1478-1480` | Correct |
| Seed bushel weight → corn | `seed-populations.ts:89-98` | Correct |
| RMA insurance | `calibrated-finance.ts:148-160` | APH 187.2 = 195×0.96; final day 155 |
| Market pricing | `markets.ts:697`; `elevator.ts:482` | Correct |
| Header/seed-plate setup | `registry-work-order-planting.ts:1158`; `work-order-planning.ts:577` | Correct |
| Replant trigger | **absent** | Gap (E-02) |
