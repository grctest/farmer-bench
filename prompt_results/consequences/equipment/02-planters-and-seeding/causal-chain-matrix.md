# Causal chain matrix

Columns: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | opening `planter_8row` cond 65, no calibration stamp | overdue by construction (`calibration.ts:304-318`) | 12% population error + emergence penalty | stand → yield | stamp unset | `calibrate_equipment {kind:'planter'}` | `PLANTER_UNCALIBRATED` | planter resale from condition/hours | fuel uplift 8% in draw | source-verified |
| Neglected | plant all season uncalibrated | each plant order gets same bounded debit | lower stand | tractor/planter shared | persists until calibrate | 1 worker-hour calibration | notice names enabling tool | — | no compounding | source-verified |
| Delayed | buy `planter_16row` but delay delivery | lead 21 days; not in fleet until delivered (`machineDelivered`) | missed window | shared tractor | delivery ordinal persists | wait or hire contractor | `MACHINE_DELIVERED` on arrival | — | no phantom capacity before delivery | source-verified (catalog + delivery predicate) |
| Severe/repeated | break planter row unit mid-order | order paused (`machinery-system.ts:556-573`) | missed window | paired tractor idle | outOfService/readyTick | repair_machine | pause reason + `repair_machine` | planter resale falls | once-keyed repair | source-verified |
| Cross-entity | tractor breakdown during planting | same order paused | delayed acreage | queued orders | condition | repair/service | grounded/breakdown notice | — | once | source-verified |
| Year-boundary | carry calibration lapse across day 365 | ordinal comparison persists | next-season error | — | `calibrationDays` persists | recalibrate | notice | age depreciation | no reset found in source | source-verified / not re-probed |
| Attempted recovery | recalibrate then replant | debit clears | stand recovery bounded by replant economics | seed supply | new interval | seed cost + labour | window/frost checks | crop lot changes | seed consumed via ledger | partially verified |
| Attempted bypass | plant unlicensed/contaminated seed | trait licence gated (`seedLotPlantingEligibility`) | — | seed lot | seedLot state | `relicense_seed_lot` (paid fine) for licence; **contamination has no gate** | eligibility refusal | — | fine posts | source-verified (licence) / finding (contamination) |

Contamination bypass is the material gap: `SeedLotContaminationState` exists in
`foundation-seams.ts` but no exit gate consumes it.
