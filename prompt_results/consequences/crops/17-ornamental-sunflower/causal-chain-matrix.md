# Causal-chain matrix — ornamental sunflower

Run identity: seed 1, standard, 365-day horizon (730 for year-boundary). Runtime not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Plant 121–166, hire hive, water/N, cut in 3 windows, cool, settle | Three graded cuts | Normal vase life | Hive/cooler/crew | History row | n/a | Cut-cycle status | Florist within cap | One posting/day | source-verified
N1 Skip hive/water/N | Neglect | Lower quality | Lower grade/stem | Bees | Persists | Hive/irrigation/N | Warnings | Lower | One cut | source-verified `bees.ts:646`
N2 Cut before bloom / after window | Mistimed | Gate false | No lot | n/a | Stand intact | Wait | Rejection | No sale | None | source-verified `flower-contract.ts:130`
N3 Miss one of three windows | No cut | No lot | Lost cut persists | n/a | Counter unchanged | n/a | Window closes | No sale | None | source-verified
N4 Warm/dry hold | `advanceFlowerQuality` | Vase life down | → `cull` | Other lots | Persists | Re-cool | Grade obs | Refused / `sell_direct` | No double | source-verified `flower-quality.ts:153`
N5 Rotate after sunflower/dry bean / frost | Sclerotinia / cold | Successor quality down / frost loss | Lower grade | Adjacent fields | History | n/a | Alerts | Lower | n/a | source-verified `crop-quality.ts:1626`; provisional hardiness
N6 Year rollover | Carry counter, cull, demand | Counter cycled | No reset | Next season | Persists | n/a | Status | Same cull | Invariants | source-verified anchors
N7 Relabel cull / oilseed convert / donate | Bypass | `persistedFlowerSaleGrade` cull; bunch-only | Refused everywhere | n/a | Lot | Dispose once | Rejection | No bushel/cash mint | One disposal | source-verified `flower-enterprise.ts:313`, `flower-contract.ts:46`
P1 Hire hive, plant on time, cut in window | Proper | Three graded cuts | Higher revenue | Hive/crew | History | Real inputs | n/a | Higher | One set | source-verified
P2 Cool immediately, settle within cap | Hold | Grade preserved | One cash posting | Florist | Consumed | Energy | In-band | Higher | No double | source-verified
P3 Build/repair cooler, regrade | Paid recovery | Better holding | Slower decay | Shared cooler | Persists | Cost | COOLER | Better grade | No mint | source-verified
