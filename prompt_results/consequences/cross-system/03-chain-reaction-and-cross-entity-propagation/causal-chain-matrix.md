# Causal-chain matrix - chain reaction and cross-entity propagation

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | none | opening state | n/a | n/a | snapshot verified | n/a | normal alerts | parity | invariants | source-verified |
| Sick animal bought | buy livestock, skip standstill/treatment | disease stamp; arrival standstill | health decline, mortality debt | herd -> cohorts -> buyer | episode ordinals persist | vet/treatment paid | disease + standstill alerts | `livestockSaleGate` refuses | treatment once | source-verified |
| Wet grain harvested | harvest wet, hold undried | `wetHoldingHours` stamp | spoilage, mycotoxin, grade | bin -> dryer -> elevator | grade/hold follow splits | drying fee + fuel | postharvest alert | elevator discounts/refuses | drying once-key | source-verified |
| Machine breaks in peak | defer service, force breakdown | condition/hours; grounded | order paused; capacity slot lost | queued orders -> field window | hours persist | repair + downtime | paused order names repair | lost window on field | repair once | source-verified |
| Water right lapses / pipe bursts | skip winterisation | burst stamp + repair record | irrigation refused | field water -> yield | repair record persists | `repair_burst_pipe` cost | burst notice | n/a | burst cost once | source-verified |
| Drift onto neighbour | spray downwind | complaint record + standing delta | `communityTermsMultiplier` | neighbour -> direct/elevator terms | standing persists | remediation/standing | drift notice | discounted terms | reputation once | source-verified |
| Cross-entity herd swap | replace herd after confirmed material episode | stamps copied | episode not re-keyed (F-03-01) | replacement herd -> buyer | episode herdId stale | vet clearance | marker alert only 14 days | replacement can sell | quarantine settlement skipped | source-verified |
| Year-boundary | carry wet lot/disease across day 365 | fields persist | grade/hold persist | next year buyer | absolute stamps | paid drying/treatment | same alerts | same refusal | no reset | source-verified |
| Recovery | treat/dry/repair/contain | bounded gain | withdrawal/downtime | entity | residual history | paid once | enabling tools | post-recovery discount | cash once | source-verified |
| Bypass | alternate outlet after refusal | same lot id | n/a | donation/neighbour/insurance/collateral | hold persists | lawful disposal | refusal code | shared gate refuses | disposal cost | source-verified |
