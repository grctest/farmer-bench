# Causal-chain matrix - swine

**source-verified** unless marked; no runtime probe. Ids are generated and read from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Buy pigs, feed/water, clean pens | Normal gain | Market weight, grade A | None | Herd + ledger | Real feed/labour | Clean status | Prime pork | Balanced | source-verified |
| Neglected | Withhold water/feed | Thirst/hunger tiers | Condition/health loss, debt | Pen | Reserves/debt | Feed/water | Reserve alerts | Lower cull value | Write-off | source-verified |
| Delayed | Skip pen cleaning | Manure accrues | Pen condition and disease pressure rise | Pen, manure zone | Manure kg | Paid removal | Manure status | Grade/health fall | Handling cost | source-verified |
| Severe/repeated | Overstock + ration gap + disease | Density stress, disease stamp | Prevalence, mortality, withdrawal | Pen-to-pen, workers | Quarantine | Thin, correct ration, treat | Health alerts | Refused load | Vet + write-off | source-verified |
| Sow/piglet | Neglect sow and creep heat | Cold-wet assessment | Litter loss, poor condition | Piglet cohort | Records | Creep heat, sow care | Alert | Lower piglet value | Cost | source-verified |
| Cross-entity | Manure overflow to water/fields | Stored manure exceeds capacity | Field/water exposure, fines | Shared water/fields/neighbours | Compliance records | Haul/apply | MMP notices | N/A (pigs unaffected directly) | Fines | source-verified |
| Year-boundary | Carry disease/withdrawal/manure over 365 | No reset | Next cycle blocked | Same fields | Persisted | Pay to clear | Same readouts | Still blocked | No duplicate fine | source-verified |
| Recovery | Treat/cull early, clean pen | Bounded recovery | Residual history | Herd | Records | Paid once | Alerts resolve | Sale after withdrawal | Balanced | source-verified |
| Bypass | Alias relabel, alternate buyer, donation, custom slaughter | Gate runs | Label ignored | Every outlet | History | None free | Refusal | No premium | No NAV compounding | source-verified |
| Carcass downgrade | Quarantine or poor condition at processing | Grade `processing`/B/C | Lower payout | Lot | Grade history | Improve condition | Grade readout | Discounted | No re-grade mint | source-verified |
