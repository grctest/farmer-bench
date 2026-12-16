# Causal-chain matrix - guardian dogs

**source-verified** unless marked; no runtime probe. Ids come from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Buy dog, care/water/walk on schedule, good yard | Walk stamp fresh, yard passes | 0.55 deterrence ceiling | None | Herd state | 800c/7d walk + feed | Clean alerts | No dog product (correct) | Balanced | source-verified |
| Neglected | Skip walk past 30 days | Freshness falls to 0 | Predation risk rises | Protected herd | Stamp persists | Walk again | Risk band up | Losses on protected stock | Chore cost | source-verified |
| Delayed | Leave yard unsecured/waterless | `guardianWalkReduction` = 0 | No deterrence despite a walked dog | All assigned herds | Yard flags | repair_yard 12,000c / water_yard 400c | Fail-closed alert | Predation losses | Repair cost | source-verified |
| Severe/repeated | Neglect feed/water/vet until injury | Health falls, disposition worse | Bite probability up, protection off | Workers, herds | Health/liability | Vet, care, rest | Welfare/bite readout | No sale; disposal cost | Liability cash | source-verified |
| Cross-entity | Lost dog during predation pressure | Kill clears walk stamp | Predation spreads to other herds/neighbours | Every protected herd, carcasses | Predation events | Replace dog 1000s cents, controls | Risk view | Protected livestock value falls | Replacement + losses | source-verified |
| Multi-herd assignment | Assign same dog to several herds | Each herd lists the dog | Deterrence counted per herd beyond real capacity (GD-01) | Multiple herds | guardianHerdIds | Choose one herd or buy more dogs | No exclusivity alert | Overstated protection | No cost for extra assignments | source-verified |
| Year-boundary | Carry stale walks/predation debt over 365 | No reset | Next-season cover still low | Same fields | Persisted | Pay to restore | Same readouts | Losses continue | No silent healing | source-verified |
| Bypass | Attempt to sell/donate/pledge dog or carcass | Sale gate/deadstock refusal | No product exists | Every outlet | History | None | Refusal code | Refused | No NAV compounding | source-verified |
| Bite incident | Handle aggressive dog, then reassign | Liability posted, capped | Debt persists | Workers, owner | Ledger entry | Reassignment cannot erase | Bite readout | N/A | Once-only liability | source-verified |
| Recovery | Repair yard, walk, reassign a fit dog | Walk reduction > 0 | Deterrence restored | Protected herd | Stamps | Paid once | Alerts resolve | Predation risk falls | Balanced | source-verified |
