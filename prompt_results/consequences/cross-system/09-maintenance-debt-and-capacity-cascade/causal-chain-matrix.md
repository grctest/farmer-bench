# Causal-chain matrix - maintenance debt and capacity cascade

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | fleet at opening condition; service baseline stamped | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Deferred service | run past 100 h / 500 km | engine hours accrue; wear | breakdown hazard and neglect uplift | paused orders, capacity | hours persist | service cost | machinery alert | resale lower | service once | source-verified |
| Breakdown | force condition/hour/neglect hazard | grounded; order paused | overdue bump (cap 7), cancel at 21d | queued orders -> field window | paused absolute days | repair + parts + downtime | paused-order alert names repair | lost window on field | repair once | source-verified |
| Parts delay | open shop job without parts | out of service; readyTick | capacity lost over calendar days | other enterprises | job persists | order parts / wait | shop status | n/a | no double charge | committed-artifact |
| Shared-capacity loss | down one machine in a two-enterprise season | one slot fewer | downstream revenue falls | scheduler across enterprises | derived each tick | repair/replacement/contractor | capacity readout | reduced | no phantom slot | source-verified |
| Missed window | paused order past agronomic window | coverage void / fitness penalty | field/crop loss persists after repair | field history | persists | replant (if window permits) | window alert | lower yield | sunk cost booked | source-verified |
| Replacement decision | compare repair vs replace | quote from state | NAV delta | collateral | machine record | auction/sale | quote readout | distressed or fair value | no caller price | source-verified |
| Debt accrual | skip upkeep | debt points | yearly accrual | repairs/cash | year-keyed totals | complete upkeep item | upkeep notice | n/a | cap respected | source-verified |
| Missing baseline | restored/legacy machine without `lastServiceEngineHours` | reads as fully serviced (F-09-01) | overdue service hidden | capacity/hazard | field persists | none until noticed | no overdue alert | n/a | under-settled | source-verified |
| Duplicate repair | complete twice / replay | once-key hit | no second charge | n/a | key persists | n/a | n/a | no double heal | idempotent | source-verified |
| Year-boundary | carry hours/debt across rollover | persists | next-season drag | all | persisted | service/repair | same alert | lower value | no reset | source-verified |
