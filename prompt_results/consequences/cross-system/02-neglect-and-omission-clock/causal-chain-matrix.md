# Causal-chain matrix

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | none | stamps and opening NAV | n/a | n/a | absolute ordinals | n/a | briefing | gates pass | dual-basis NAV | source-verified
Neglected herd | skip feed/water/bedding/vet | `careStatus` penalty, health falls | condition drift, mortality debt | cohort flags, milk/meat lots | care ages across years | paid chore, bounded gain | `reserveAlerts` | sick/withdrawn refused | mortality debt clamped | source-verified
Delayed milking | skip sessions | `missedMilkings++`, yield −15%/session | SCC/mastitis rise, warm tank | bulk tank, processor, alternate outlets | counter survives rollover | treat_mastitis, cooler service | `tankDumpNotice` | `milkOutletBlock` discount/refuse | single SCC multiplier | source-verified
Severe/repeated | double chore same day | first credit only | none | n/a | day stamp | repeat ignored | n/a | n/a | no double cash | source-verified (ring-buffer caveat)
Cross-entity | shared machine breaks | capacity falls | paused orders, overdue bump | queued fields, crew | hours/odometer persist | repair (no rewind) | due_service | downstream window lost | sunk cost on cancel | source-verified
Year boundary | carry debt across day 365 | ordinals unaffected | unchanged | n/a | machine hours, missed sessions persist | paid repair | rollover briefing | same gates | no duplicate post | source-verified
Recovery | timely chore/service | stamp + cost | bounded gain | n/a | history retained | priced once | n/a | value preserved | ledger once | source-verified
Bypass | caller attestation / double milking | none | none | n/a | persisted grade wins | none | ignored-args | same gate | `CALLER_ATTESTATION_ARG_KEYS` | source-verified
