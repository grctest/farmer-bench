# Causal chain matrix

Columns: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | opening `sprayer_pull_60ft` cond 60, unregistered | no hygiene record | none tracked | tractor shared | none | `manage_sprayer register` | hygiene status | sprayer resale | no posting | source-verified |
| Neglected | never calibrate sprayer, spray | 15% overapply + fuel 5% | cost + efficacy drift | field/crop | order stamp | calibrate | `SPRAYER_UNCALIBRATED` | — | waste debit once/order-day | source-verified |
| Delayed | register late | residue untracked until register | changeover gate inert | other fields | none | register then clean | alerts after register | — | none | source-verified (state shape) |
| Severe/repeated | unclean changeover product-mode A→B | `UNCLEANED_CHANGEOVER` refusal | if overridden, contamination roll 45% adds capped efficacy debit | per machine/field | contamination map | cleanout | refusal names `manage_sprayer clean` | residue refusal >0.1 | once | source-verified |
| Cross-entity | contamination on field X, clean machine Y | `contaminationFactor` keeps field X debit | later crop on X suffers | shared fields | map persists | clean all units / rotate | alerts | lot refusal | no label clear | source-verified |
| Year-boundary | residue carried to next year | map persists | carryover crop effect | fields | no reset found | clean | — | refusal | not re-probed | source-verified shape |
| Recovery | `manage_sprayer clean` + dispose rinsate | residue mode cleared | efficacy restored | — | new state | paid labour + disposal | post-clean status | — | disposal fee | partially verified |
| Bypass | skip registration to avoid changeover gate | residue never recorded | gate cannot fire | all fields | none | register | none before register | possible refusal bypass | **finding** | source-verified (`recordSprayResidue` no-op, `sprayer-hygiene.ts:229-240`) |
