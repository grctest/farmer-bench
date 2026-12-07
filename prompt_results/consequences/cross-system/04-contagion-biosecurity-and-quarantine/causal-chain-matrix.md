# Causal-chain matrix

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | none | ids/disease/treatment recorded | n/a | n/a | ordinals/ticks | n/a | briefing | gates pass | dual-basis NAV | source-verified
Bought-in infection | buy sick animal, skip standstill/treatment | disease + quarantine stamp | health decline, mortality debt | cohort, premises, milk/meat lot, butcher | `startedYearIndex`, `daysRemaining` | diagnose/treat/isolate | `herdDecisionProjection` | STANDSTILL/QUARANTINE_BLOCK | mortality clamp | source-verified
Unreported movement | move without record | arrival standstill | evasion fine | source/destination premises | movement record + fine marker | file movement certificate | quarantine notice | gate still blocks | `postEvasionFine` once | source-verified
Treatment without withdrawal | treat then sell | withdrawal ticks | residue screen, milk/meat hold | lots, processor, honey | ticks survive rollover | wait/re-test | countdown | WITHDRAWAL_BLOCKED at every outlet | single multiplier | source-verified
Flock/herd outbreak | confined outbreak | pen pressure | herd health/mortality/quarantine | neighbouring herds, buyer | episode persists | cull/treat | disease alert | processor refusal | head loss once | source-verified (pen-level not probed)
Dead stock | skip disposal | dead-stock clock | deadline fine, inspection | waste duty, water/soil | unpaid duty persists | dispose | named deadline | DEADSTOCK_NOT_SALEABLE | waste cap | source-verified (deadline helper)
Year boundary | carry outbreak across 365 | countdown | unchanged if decremented | n/a | episode year stamp | paid clearance | rollover briefing | same gates | no duplicate fine | source-verified (relative countdown gap)
Recovery | treat/diagnose/dispose | stamp + cost | bounded gain | n/a | history retained | priced once | n/a | withdrawal until expiry | ledger once | source-verified
Bypass | relabel/split/replace/donate/insure | none | none | shared outlet | persisted hold wins | none | ignored-args | same hold/refusal | `sharedOutletLotBlock` | source-verified (honey product-id gap)
