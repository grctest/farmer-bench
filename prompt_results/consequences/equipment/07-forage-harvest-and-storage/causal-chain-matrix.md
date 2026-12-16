# Causal-chain matrix - forage harvest and storage

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
B1 baseline | four implements not owned; alfalfa/cover not planted | no forage chain | n/a | n/a | n/a | buy implement + tractor | catalog only | n/a | opening ledger balanced | source-verified
N1 wet bale | bale above severe moisture | wet-bale flag, heating risk | combustion loss up to 20% in a night, mold | co-stored bales, structure | moisture/quality persist | dry, move storage, test | combustion alert | blocked sale result | disposal duty once | source-verified
N2 rain on window | rain before baling | grade drop via `forageGradeAfterRain` | lower price/feed value | herd ration | lot grade persists | re-rake/re-bale | cut-window alert | lower price | no premium | source-verified
N3 cover termination | fail termination with mulcher/roller | cover remains | weed/legacy next seasons | rotation | field history persists | re-terminate, re-seed | field alerts | next crop penalized | annual credit once | source-verified
N4 storage full | bale into full barn | refusal, windrow left intact | capacity starvation | shared storage | n/a | move storage or sell | capacity alert | n/a | no mint | source-verified
N5 break | cutter/bailer breaks mid-window | order paused, downtime | missed cut window | crew capacity | repair debt persists | repair/parts | pause notice | machine quote lower | repair once | source-verified
N6 feed diversion | feed an unsafe bale | ration consumes the lot (`consumeStoredForage` has no unsafe gate) | herd health debit | herd | lot disappears into ration | none in the feed path; Night disposal duty may still post | `UNSAFE_FORAGE_REFUSED` notice (sale/disposal side) | refused at sale, but consumed as feed | disposal duty once | source-verified (F-07-01)
N7 year boundary | carry lot damage and implement debt | none reset | next-season feed/cash | next season | persists | all paid paths | year-stamped notices | older machine lower | no reset | source-verified
R1 recovery | test, move, repair promptly | RFV revalues the lot, storage loss band changes | bounded | n/a | test resolved | 4,500c test | lab report | revalued price | once | source-verified
X1 bypass | caller grade/moisture, lot relabel, alternate buyer | caller labels ignored; alternate buyer shares `assertLotSaleable` | none | outlets | persisted grade | lawful disposal | refusal code | no premium | no mint | source-verified
