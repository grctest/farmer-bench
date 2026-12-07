# Causal-chain matrix

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | none | opening NAV and stamps recorded | n/a | n/a | all stamps are absolute ordinals | n/a | `buildObservation` | gates pass | `computeNav` dual basis | source-verified
Neglected herd | omit feed/water/bedding/vet via `husbandry_task` | `careStatus` penalty/day; `healthPct` falls | condition drift, `settleMortality` head loss | cohort nutrition flags, milk/meat lot provenance | `herd.care` ages across years; `startedYearIndex` on episode | feed/vet chore (paid), bounded health delta | `reserveAlerts`, `herdDecisionProjection` | `livestockSaleGate` refuses sick/withdrawn | mortality debt clamped; ledger once | source-verified
Delayed grain | wet harvest, no drying | `wetHoldingHours` stamped | mycotoxin index rises, spoilage bu | bin mates via `coStoredMateRiskIndexes`, dryer, buyer | `wetHoldingHours` survives split/day 365 | `dryGrainLot` + aeration; residual `heatDamageApplied` | `grainStorageRiskReadout` | `effectiveGradeForLot` → `sample` | drying fee ledger once | source-verified
Severe/repeated | repeat chore same day | first credit only | none extra | n/a | day stamp | second claim ignored | n/a | n/a | no double cash/heal | source-verified
Cross-entity | HPAI on one herd | `disease.controlZoneMiles` | sale block | `persistedZoneDistanceMiles` (link-only) | `daysRemaining` | test/cull | quarantine notice | CONTROL_ZONE_BLOCK (avian) | postEvasionFine once | source-verified (gap for non-avian)
Year boundary | carry damage across day 365 | stamps are ordinals | unchanged | n/a | `serviceCreditPostedYearIndex`, `heatDamageApplied` survive | paid repair | rollover briefing | same gates | no duplicate post | source-verified
Recovery | treat/dry/clean | stamp + cost | bounded gain | n/a | history retained | priced once | namedDeadlines | withdrawal still blocks | ledger once | source-verified
Bypass | caller relabel / lot split / herd replace | none | none | persisted grade/hold wins | n/a | none | ignored-args echoed | same gate refuses | `CALLER_ATTESTATION_ARG_KEYS` | source-verified
