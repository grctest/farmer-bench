# Causal-chain matrix - sheep

**source-verified** unless marked; no runtime probe. Ids are generated and read from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Rotate/rest, hoof/parasite checks, sheep-mineral, annual shear | Forage drawn, parasite low, clip taken | Stable health, wool lot | None | Herd + paddock + lot | Real chore/feed cost | Clean alerts | Full wool/cull grade | Balanced | source-verified |
| Neglected | Skip rest and parasite checks a season | Parasite gain 0.05/graze day | Health falls, mortality share rises | Flock, lamb crop | Parasite persists | Rest, drench | Overgrazing/health alerts | Lower lamb value | Write-off | source-verified |
| Delayed | Skip hoof checks | Lameness score rises in husbandry | Lame ewes, cull/downgrade | Flock | Lameness persists | Hoof trim 3000c/4h | Chore alert | Processor downgrade | Cost | source-verified |
| Copper | Feed cattle `mineral-mix` | Dose stamps, copper disease | Mortality share, 28-day withdrawal | Whole flock | Stamps + treatment | Sheep-mineral, vet | Copper outcome tag | Sale blocked | Vet cost + write-off | source-verified |
| Severe/repeated | Overstock + disease + no guardians | Predation and disease | Flock-wide loss, debt | Neighbour paddocks/herds | Quarantine/predation history | Treat, controls, guardians | Risk view | Refused/discounted | Treatment + losses | source-verified |
| Year-boundary | Carry parasite/copper/shear year over 365 | No reset | Next-year clip graded from current fleece | Same fields | Persisted | Pay to clear | Same readouts | Next-year discount | No duplicate charge | source-verified |
| Recovery | Rest, check, treat, shear | Bounded recovery | Residual history | Flock | Records | Paid once | Alerts resolve | Sale after withdrawal | Balanced | source-verified |
| Bypass | Relabel wool/lamb, donation, custom slaughter, ownership transfer | Gate runs | Label ignored | Every outlet | History migrates | None free | Refusal | No premium | No NAV compounding | source-verified |
| Unshorn year | Leave flock unshorn through rollover | No clip lot | Next clip lower grade, heat relief lost | Wool lot | Shear year persists | Shear late | Overdue shear | Lower wool price | No fresh-wool mint | source-verified |
| Lame cull | Lame ewe via hoof score | `cullClassForHerd` reads score only if passed | No caller passes it (SH-01) | Herd | Health/condition still cull | Treat/cull | No lameness reason | Grades by health only | Quote may be high | source-verified |
