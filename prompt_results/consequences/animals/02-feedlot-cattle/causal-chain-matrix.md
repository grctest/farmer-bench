# Causal-chain matrix - feedlot cattle

**source-verified** unless marked; no runtime probe. `<herd.id>` and `<slot>` come from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Buy 10-60 feeders, complete ration, water, pen cleaning | Intake and gain normal | Market weight reached | None | HerdState + ledger | Feed/water/labour | Clean care status | Prime/choice carcass | Balanced ledger | source-verified |
| Neglected | Skip feed/water | Hunger/thirst tiers rise | Condition/health fall, head lost | Pen-mates | Reserves and debt | Feed/water haul | Reserve alerts | Cull value falls | Mortality write-off | source-verified |
| Delayed | Leave pen dirty past 7 days | `pen_cleaning_due` care reason | Pen condition and gain factor fall, pathogen pressure rises | Barn hygiene -> disease hazard | Bedding stamp | Paid pen cleaning | Feedlot-only alert | Grade capped by health | Cleaning cost | source-verified |
| Severe/repeated | Overdense pen + untreated BRD + heat | Disease stamped, quarantine | Prevalence grows, mortality, withdrawal | Pen-wide SEIR, neighbour herd | Quarantine and treatments | Treat, thin, cool, dispose | `HERD_PREVALENCE` | Processor refuses load | Vet cash + write-off | source-verified |
| Ration failure | Abrupt phase switch, incomplete mix | `rationSwitchPenalty`, incomplete ration | Lower gain/FCR, grade ceiling `standard` | Whole pen | Ration stamp | Correct mix | Ration status | Carcass downgraded | Feed cost + lower proceeds | source-verified |
| Cross-entity | One pen contaminates shared water/ration lot | Pen disease and slot delay | Other lots wait in queue | Shared bunk/water, crew, queue | Processor slot ledger | Clean up, re-book | Queue refusal | Other loads delayed | No double slot revenue | source-verified |
| Year-boundary | Carry disease/withdrawal/pen state over day 365 | No reset path | Next batch/value still affected | Movement stamp migration | Persisted fields | Pay to clear | Same status reads | Next-year sale blocked | No duplicate charge | source-verified |
| Recovery | Correct ration, treat with withdrawal, clean pen | Health recovers bounded | Residual history remains | Whole pen benefit | Treatment records | Paid once | Enabling tool resolves | Sale after withdrawal | Balanced postings | source-verified |
| Bypass | Caller grade label, donation, alternate buyer, custom slaughter | Gate evaluated first | Ignored args echoed | Every outlet shares gate | History follows herd | None free | Refusal code | Refused/downgraded | No NAV compounding | source-verified |
| Slot double-book / late load | Book two loads for the same processor day, deliver late | Second booking refused via `processorSlotLedgerKey` | Late load priced | Queue | Slot ledger persists | Re-book next day | Slot error | Late discount 5% | No double-posted slot revenue | source-verified |
