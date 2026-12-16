# Causal-chain matrix - grain trucks and hauling

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
B1 baseline | opening 25t truck 60/6500h, one truck slot | haul runs | normal wear and fuel | n/a | condition/hours persist | service | status rows | resale below basis | opening ledger balanced | source-verified
N1 overload | load above 25 short tons / spring axle | `PAYLOAD_EXCEEDED` or `SPRING_FROST_AXLE_LIMIT` refusal before mutation | none | n/a | n/a | split the load | verdict data carries capacityBu/axle | n/a | no post | source-verified
N1b unit mismatch | haul wheat to the 56 lb/bu derived cap | accepted at the same bushel cap as corn | physical payload ~7% high for 60 lb/bu crops | axle/GVW in reality | n/a | load fewer bushels | none (no alert) | n/a | n/a | source-verified (F-05-01)
N2 no booking / no CDL | `haul_load` without a same-day `schedule_delivery`, or beyond 150 miles without CDL | tool refusal / `REGULATORY_BLOCK` | missed window | elevator queue | booking persists | book delivery, hire certified driver | refusal names enabling tool | n/a | no post | source-verified
N3 delay / contamination | hold wet grain, mix grades in the trailer | wet-holding clock advances; trailer cleanout required | heating/mycotoxin, grade loss | co-stored lots | lot quality record | dry, clean trailer 5,000c, rebook | storage alerts | buyer downgrade/refusal | grade truth once | source-verified
N4 truck break | fail the only truck mid-harvest | shared truck slot lost, orders pause | combine tank fills, harvest stops | crew capacity | out-of-service persists | repair quote/downtime | pause notice | truck quote lower | repair once | source-verified
N5 crash/spill | structural trailer failure or fuel/hydraulic spill | `recordMachineSpill`, cleanup quote 3,600c + 15c/L | reporting violation if uncontained | road/water/soil attribution to a field | spill record persists | contain, clean | `MACHINE_SPILL` / violation | n/a | cleanup once | source-verified
N6 double booking | bind the same truck to two live hauls | `TRUCK_DOUBLE_BOOKING_CODE` refusal | none | n/a | n/a | finish or cancel the first order | refusal names bound order | n/a | no post | source-verified
N7 year boundary | carry wear, debt, receivables | none reset | next-season cost | next season | persists | settle/repair | year-stamped notices | older truck lower | no reset | source-verified
R1 recovery | repair/refuel and rebook | capacity restored | residual hours | n/a | repair key | paid once | receipt | improved quote | once | source-verified
X1 bypass | caller price/grade/payload, donation, feed diversion | ignored/echoed; donation shares the lot gate | none | all outlets | persisted gate | lawful disposal | refusal code | no premium | no mint | source-verified
