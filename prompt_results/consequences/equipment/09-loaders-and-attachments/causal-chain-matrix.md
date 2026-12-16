# Causal-chain matrix - loaders and attachments

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
B1 baseline | no loader owned | no construct orders possible | n/a | n/a | n/a | buy loader + attachment (0-day lead) | catalog only | n/a | opening ledger balanced | source-verified
N1 wrong attachment | bind bucket to a grade job | `WRONG_ATTACHMENT` refusal (suitability from the engine table) | none | n/a | n/a | switch to blade | verdict detail lists suitable tasks | n/a | no post | source-verified
N1b misuse override | accept wrong attachment with override | +25% hours priced | faster wear | n/a | condition persists | repair | detail says misused | resale lower | wear once | source-verified
N2 overload | attempt load above `ratedLoadT` | `LOADER_OVERLOAD` refusal | none | n/a | n/a | reduce load | verdict carries overload ratio | n/a | no post | source-verified
N3 neglect | run until the loader is grounded | `machineGrounded` -> order paused, `MACHINE_OUT_OF_SERVICE` | missed window | every construct order waits | out-of-service persists | refuel/service/repair | pause notice | machine quote lower | repair once | source-verified
N4 defective ditch/culvert | build a low-condition drainage asset | asset condition persisted; service derate | blocked drainage -> flooded fields | crops/structures/water | failure flag persists | inspect/repair | drainage alerts | damaged crop grade | repair once | source-verified
N5 storm/flood | leave a fresh asset unprotected | `applyStructureWeatherDamage`/flood exposure | compounded condition loss | neighbouring assets | stamps persist | sandbag/protect, repair | storm notice | distressed resale | event once | source-verified
N6 worker/neighbour damage | untrained or fatigued operator | safety gate refusal or injury | liability | crew | injury persists | train/rest | gate names training | n/a | comp once | source-verified
N7 year boundary | carry loader wear, asset defects, debt | none reset | next-season cost | next season | persists | repair | year-stamped notices | older machine lower | no reset | source-verified
R1 recovery | rework defect, repair, inspect | condition restored; defect cleared | bounded | n/a | repair history | paid | receipt | improved quote | once | source-verified
X1 bypass | relabel attachment, caller condition/load override, cancel order | caller values ignored/echoed; construct stamp blocks replay | none | n/a | persisted | none | result echoes ignored | no premium | no mint | source-verified
