# Causal chain matrix

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | correct ration, milking, cooler | stable SCC/grade | slow wear | herd | state persists | service | status tools | normal price | one settlement | source-verified |
| Wrong TMR | abrupt ration switch | switch penalty | intake loss | whole herd | policy persists | correct ration | herdRationStatus | lower product | feed consume | source-verified (symbols) |
| Contaminated feed | feed hazard | hazard flag | health/intake loss | herd | hazard persists | clean/segregate | feedHazard | refusal | none | source-verified (symbols) |
| Missed milking | skip milking | `missedMilkingFactor` | SCC/mastitis climb | herd-wide | SCC persists | resume routine | SCC alert | discount | milk settle | source-verified (symbols) |
| Tank cooling failure | skip service in heat | temp rises | spoilage, dump | whole tank | temp history | service cooler | `tankDumpNotice` | processor refusal | dump loss | source-verified (symbols) |
| Mixer/parlor/tank breakdown | neglect/wear | outOfService | work pauses | milking/feeding | readyTick | repair | breakdown alert | lost output | repair post | source-verified (symbols) |
| Unqualified operator | misuse | gate refusal | none | none | none | qualify/hire | gate data | none | none | source-verified (symbols) |
| Dairy not bootstrapped | run dairy before setup | no dairy path | no milk | none | none | `dairyBootstrapPath` | bootstrap disclosure | none | bootstrap cost | source-verified |
| Bypass | route refused milk elsewhere | same spoilage gate | none | none | none | none | refusal | no laundering | no mint | not re-probed |
| Year boundary | carry SCC/spoilage/debt | none reset | next-season cost | same herd/assets | persists | same recoveries | same alerts | same refusal | same posts | not re-probed |
