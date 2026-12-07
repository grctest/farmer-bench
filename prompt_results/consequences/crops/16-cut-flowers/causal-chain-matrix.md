# Causal-chain matrix — cut flowers

Run identity: seed 1, standard, 365-day horizon (730 for year-boundary). Runtime not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Plant days 91–140, water/N, hive, cut in window, cool, settle | Four graded cuts | Normal vase life | Bees/cooler/crew | History row | n/a | Cut-cycle status | Florist demand within cap | One posting per day | source-verified
N1 Skip water/N/pollination | Neglect through bloom | Lower cumulativeQuality | Lower grade/stem | Hive/bees | Stand persists | Irrigate/N/hive (paid) | Stress warnings | Lower price | One cut | source-verified `agronomy.ts`, `bees.ts:645`
N2 Cut before flowering / after window | Mistimed | `flowerHarvestReady` false | No lot | n/a | Stand intact | Wait next window | Rejection | No sale | No posting | source-verified `flower-contract.ts:130`
N3 Miss one of four windows | No cut | No bunch lot | Lost cut persists (no free later cut) | n/a | Cut counter unchanged | n/a | Window closes | No sale | No posting | source-verified
N4 Warm/dry hold past vase life | `advanceFlowerQuality` | Vase life down, grade cascades | → `cull` | Other held lots | Lot persists | Re-cool (bounded) | Grade observation | Refused / `sell_direct` | No double | source-verified `flower-quality.ts:153`, `:240`
N5 Rotate after sclerotinia host / frost | Host pressure / cold | Successor quality down / frost loss | Lower grade | Adjacent fields | History | n/a | Alerts | Lower | n/a | source-verified `crop-quality.ts:1629`; hardiness provisional `water-rights.ts:1175`
N6 Year rollover | Carry cut counter, cull lots, demand | Counter cycled by year | No reset | Next season | Persists | n/a | Status | Same cull | Invariants | source-verified (anchors); rollover branch not fully read
N7 Rename cull and resell/donate | Bypass | `persistedFlowerSaleGrade` = cull | Refused everywhere | n/a | Lot | `disposeFlowerLot` once | Rejection | No cash mint | One disposal | source-verified `flower-enterprise.ts:313`
P1 On-time plant, pollinate, cut in window | Proper care | Four graded cuts | Higher realised revenue | Bees/crew | History | Real inputs | n/a | Higher | One set | source-verified
P2 Cool immediately, settle within cap | `hold_flowers` | Grade preserved | One cash posting | Florist | Lot consumed | Cooler energy | In-band | Higher | No double | source-verified `flower-enterprise.ts:297`
P3 Build/repair cooler and regrade | Paid recovery | Better holding | Slower decay | Shared cooler | Persists | Build/repair cost | COOLER codes | Better grade | No mint | source-verified
