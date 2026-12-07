# Causal-chain matrix — pumpkin

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum plant, pollination contract, hand-pick | Stand + set | Normal fill | n/a | History | n/a | Status | 4¢/lb | Ticket posts | source-verified |
| N1 window/frost | Plant outside window, frost | Stand/fruit injury | `frostInjuryPct` up | n/a | Failed stand | Replant | Frost alert | Grade B/C ceiling | Cash debit | source-verified |
| N2 no harvest | Omit hand-pick | Standing fruit | Frost/rot | n/a | Carries next year | Late pick | Horizon marker | No phantom lot | No cash | partially verified |
| N3 no pollination | Skip contract; spray at bloom | Fruit-set loss | Lower grade | Hives/neighbours | n/a | Hive booking | Not verified | Lower price | n/a | source-verified requirement |
| N4 warm/chilled hold | Hold >14 days or <10 °C | Quality decay | Rot/chilling | Shared holding | Lot condition | Re-cool/sort | Not verified | Lower grade | Dock | partially verified |
| N5 bruise + alternate buyer | Bruise, route elsewhere | Same grade gate | n/a | n/a | Lot truth | n/a | n/a | Same refusal | No cash mint | source-verified |
| N6 year boundary | Carry failed stand/lot | n/a | Next-season effects | n/a | Persisted | n/a | n/a | n/a | Invariants | not re-probed |
| N7 replant/re-cool | Paid recovery | Bounded | Residual damage | n/a | n/a | Real cost | n/a | Improved grade | Cash once | partially verified |
| P1 optimum + contract | Plant window, active contract | Good set | Higher grade | n/a | n/a | Input cost | n/a | Full price | Ticket | partially verified |
| P2 timely pick + cool | Correct hold | Low injury | Grade preserved | n/a | n/a | Labour/holding | n/a | Full price | Ticket | partially verified |
| P3 sort/divert | Rejected lot | Disposal | n/a | n/a | No saleable lot | Disposal cost | n/a | Zero payable | Posts once | source-verified |
