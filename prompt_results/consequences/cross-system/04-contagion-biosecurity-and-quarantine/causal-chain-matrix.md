# Causal-chain matrix - contagion, biosecurity and quarantine

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | opening herds, no disease | n/a | n/a | snapshot verified | n/a | normal | parity | invariants | source-verified |
| Bought-in infection | buy sick animal, skip standstill | arrival standstill; disease stamp | health decline, mortality debt | herd -> cohort -> premises -> butcher | episode ordinals persist | vet/treatment paid | disease + standstill alert | `livestockSaleGate` refuses | treatment once | source-verified |
| Unreported movement | move animals without record | movement row absent; evasion marker | fine posts once | source/destination herds | marker persists | file movement/certificate | evasion notice | gate posts fine then blocks standstill | ledger once-key | source-verified |
| Treat then sell | treat inside withdrawal | treatment record | withdrawal ticks | milk/meat lots -> processor | countdown persists | await expiry or vet | withdrawal alert | `WITHDRAWAL_BLOCKED` | no sale cash | source-verified |
| Outbreak across pens | seeded disease in one pen | SEIR on that pen | herd prevalence/mortality | only exposed pens | per-head records | vaccination/treatment | pen health alert | herd-wide rollup once | mortality debt once | source-verified (lat) |
| Honey residue hold | treat/bottle early | hold tick | `apiarySaleBlocked` | honey outlet | hold persists | lawful disposal or verified re-sample | honey alert | refused | disposal cost | source-verified |
| Bypass honey hold | `clear_honey_residue {verified:true}` | flag cleared | withdrawal still runs | honey outlet | no test record (F-04-01) | free attestation | tool resolves | residue branch passes | no fee | source-verified |
| Herd replacement | replace after confirmed episode | stamps copied | episode not re-keyed (F-04-02) | replacement -> buyer | 14-day marker only | vet clearance | marker alert | may sell after 14d | quarantine settlement skipped | source-verified |
| Dead stock | leave carcass uncollected | deadline clock | notice fine, inspection | waste duty -> water/soil -> neighbour | markers persist | render/compost/bury | dead-stock notice | n/a | duty once | source-verified |
| Year-boundary | carry disease/withdrawal into new year | herd persists | gate still blocks | next year | absolute ticks | paid clearance | same alert | same refusal | no reset | source-verified |
| Duplicate processing | deliver to full slot then retry | slot key exists | second booking refused | processor | key persists | wait/another day | capacity alert | no double head removal | no slot mint | source-verified |
