# Causal-chain matrix — dry bean

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | In-window plant, clean rotation, timely harvest | Stand | Normal fill | n/a | History | n/a | Status | 35¢/lb | Ticket posts | source-verified |
| N1 window/frost | Plant outside window, frost pod fill | Stand loss | Lower grade | n/a | Failed stand | Replant | Not verified | No lot | Cash debit | partially verified |
| N2 no harvest | Omit harvest past Oct 20 | Shatter begins | `dryBeanPodShatterLb` | n/a | Carries next year | Late harvest | Shatter alert | Lower lb | n/a | source-verified |
| N3 wet harvest + hot bin | Harvest >22%, hold warm | High moisture | Shrink, `siloHeatingRisk`, sample | Bin mixing | Lot condition | Re-dry/aerate | Not verified | Sample grade | Dock lines | source-verified helpers |
| N4 hot dryer | Air >35 °C | Heat damage | Grade loss | n/a | Lot | Recondition | Not verified | Lower price | Dock | partially verified |
| N5 sunflower predecessor | Follow sunflower, skip fungicide | Sclerotinia pressure | Grade loss | Neighbour fields | Pathogen pressure | Fungicide window | Not verified | US No.2/sample | Grade discount | source-verified |
| N6 year boundary | Carry pressure/sample lot | n/a | Next-season effects | Rotation | Persisted | n/a | n/a | n/a | Invariants | not re-probed |
| N7 relabel / alternate buyer | Relabel sample lot | Caller label ignored | n/a | n/a | Lot truth | n/a | n/a | Same refusal | No cash mint | source-verified |
| P1 clean rotation + fungicide | On time | Good stand | Lower pressure | n/a | n/a | Input cost | n/a | Higher grade | Ticket | partially verified |
| P2 harvest at moisture, dry <35 °C | Correct | Low moisture | Grade preserved | n/a | n/a | Fuel/shrink | n/a | Full price | Ticket | partially verified |
| P3 sort/divert | Sample lot | Disposal | n/a | n/a | No saleable lot | Disposal cost | n/a | Zero payable | Posts once | source-verified |
