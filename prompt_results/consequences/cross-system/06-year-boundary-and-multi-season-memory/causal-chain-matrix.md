# Causal-chain matrix - year boundary and multi-season memory

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | opening state, year 0 | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Neglected weeds | escape weeds late season | `weedSeedbank` rises | resistance and next-year pressure | next crop stand | seedbank clamped 0..1 | spray/mechanical control | weed alert + scout tool | yield penalty | ledger costs | source-verified |
| Delayed service | defer machine service across year | hours accrue | breakdown hazard next year | shared capacity | hours persist | paid service/repair | machinery alert | lower resale | repair once | source-verified |
| Severe/repeated compaction | repeated wet tillage | `deepCompaction` write | disclosed 0.9/year carry | next-year stand/NAV | field persists; decay never applied (F-06-01) | deep till | carryover alert | NAV prices 100% | no carry settlement | source-verified |
| Cross-entity disease | confirmed material episode then herd swap | stamps copied | episode not re-keyed (F-06-03) | replacement -> buyer | 14-day marker | vet clearance | marker alert | may sell after 14d | quarantine settlement skipped | source-verified |
| Year-boundary waste | no pickup in year 0, roll over | last pickup stamp | no missed notice/fine (F-06-02) | soil/water/neighbour | stamp legal but unread | collect_waste | no alert | n/a | nothing settles | source-verified |
| Unpaid obligation | leave payable at year end | payable persists | interest/penalty | next-year payable wall | ledger persists | repay/credit | payable alert | n/a | posts once | committed-artifact |
| Buyer default | damage standing | standing key moves | next-year terms worse | direct/elevator | standing persists | appeal/rebuild | standing alert | discounted terms | reputation once | committed-artifact |
| Recovery | rip/prune/repay/treat before boundary | bounded gain | less next-year drag | field/herd | history retained | paid once | enabling tool | improved but not free premium | cash once | source-verified |
| Bypass | `end_phase`/year restart to clear losses | no state reset | ledger and field persist | all | hash stable | none | n/a | no laundering | replay keeps truth | committed-artifact |
