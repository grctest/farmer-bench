# Causal chain matrix

Columns: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | opening `grain_truck_25t` cond 60 / 6500 h; no second truck | haul works | wear, fuel | shared slot | condition/hours | service/repair | status | truck resale | receipt once | source-verified |
| Neglected | skip tyre calibration/service | fuel uplift + wear | breakdown odds | order pause | odometer/condition | calibrate/service | `TYRES_UNCALIBRATED` (if stamp exists) / `SERVICE_DUE` | resale falls | once | source-verified |
| Delayed | wait on second truck | 7-day lead; no slot until delivered | missed delivery | shared capacity | delivery ordinal | rebook/custom haul | `MACHINE_DELIVERED` | collateral value | no phantom slot | source-verified (catalog + delivery) |
| Severe/repeated | overload | if catalog supplied: `PAYLOAD_EXCEEDED`/`GVW_BREACH`/`SPRING_FROST_AXLE_LIMIT`; if not: accepted | wear/compliance | road safety | none | split load | coded refusal | — | no mutation on refusal | source-verified (`HaulLoadGateCode`) |
| Cross-entity | break one truck in harvest | shared slot lost, order paused | combine/bin back-up | second truck | condition | repair + second truck | pause + `repair_machine` | truck resale | once | source-verified (pair) / partially (starvation) |
| Year-boundary | carry wear, receivables, bed contamination | persists | next-season cost | lots | state persists | service/cleanout | alerts | resale/refusal | no reset found | not re-probed |
| Recovery | split load + clean bed + repair | delivery completes | quality preserved | elevator | cleanout stamp | paid | `TRAILER_CARRYOVER_BLOCKED` clears | lot accepted | fee once | partially verified |
| Bypass | call load gate without equipment catalog | gate returns `OK` (`crop-haul.ts:391-393`) | overload unpunished | road/wear | none | fix caller | no refusal | — | **finding** | source-verified |

## FB-EQ05-01 detail

`haulLoadGate` short-circuits to `{ok:true}` when `equipment === undefined`. The
payload/GVW/axle checks below that line are then never evaluated. This is safe only
if every public haul caller supplies the catalog.
