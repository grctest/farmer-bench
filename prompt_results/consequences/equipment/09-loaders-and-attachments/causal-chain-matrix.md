# Causal chain matrix

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | correct attachment, service | construct completes | asset condition gain | structure service | stamps persist | repair later | get_infrastructure_status | normal resale | one post | source-verified |
| Wrong attachment | bind non-construct implement | gate refusal | none | none | none | reconfigure | configure error | none | none | source-verified |
| Overload | exceed rated load | gate refusal with diagnostic wear/tip figures; no wear uplift or tip outcome is settled (NEW-01) | none | none | none | lower load / reconfigure | configure error data | distressed resale | repair post | source-verified (corrected in enhancement pass) |
| Neglect fuel/service | skip service | grounded | order pause | all construct work | service debt | refuel/repair | get_machinery_status | lower resale | repair post | source-verified (symbols) |
| Defective ditch/culvert | bad construct | low asset condition | drainage block | adjacent fields | failed flag | inspect/repair | get_drainage_status | crop loss | one post | source-verified |
| Storm/flood | unprotected event | structure condition loss | resale loss | structure + asset | storm stamp | protect/repair | get_structure_status | lower NAV | one damage | source-verified |
| Tile blowout | storm on tile | drainage lost | field crop loss | field | blowout flag | repair_tile | get_drainage_status | lower yield | one post | source-verified |
| Worker injury | unsafe operation | incident | availability loss | crew | liability | repair/hire | safety gate | lower capacity | liability post | not re-probed |
| Bypass | relabel attachment / cancel order | no caller upgrade | none | none | none | none | refusal | persisted truth | no double | source-verified (precondition) |
| Year boundary | carry damage/debt | none reset | next-season cost | same assets | persists | same recoveries | same alerts | same resale | same posts | not re-probed |
