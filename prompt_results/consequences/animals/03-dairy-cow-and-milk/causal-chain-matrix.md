# Causal-chain matrix - dairy cow and milk

**source-verified** unless marked; no runtime probe. Ids are generated and read from state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Milk twice daily, service cooler, clean bedding | Yield on curve, SCC ~80, tank <= 4 C | Full grade and components | None | Lactation + tank state | Real upkeep | Clean tank readout | Premium/standard milk | Balanced ledger | source-verified |
| Neglected | Skip milkings repeatedly | `missed` rises, yield x(1-0.15/session) | Mastitis cases, SCC uplift, lower grade | Herd tank | Missed/SCC/mastitis persist | Resume; treat | Tank + SCC alerts | Discounted or refused | Yield loss | source-verified |
| Delayed | Skip bedding/udder checks | Bedding age grows | Mastitis pressure multiplier up to 2x | Whole herd tank | Bedding stamp | Clean bedding, treat | Care reasons | Grade discount | Treatment cost | source-verified |
| Severe/repeated | Cooler failure + mastitis + hold through warm night | Tank temp climbs 3 C/tick toward 20 C | Dump share 0..1; spoilage; full dump | Commingled lots | Tank temp + hold stamps | Service cooler 4500c, cool 900c | `WARM_TANK`/`COOLER_FAILURE` | Full dump refuses sale | Disposal cost, no cash | source-verified |
| Cross-entity | One HPAI/high-SCC cow commingled | Hold applied, worst lot gates | Whole tank unsaleable | Shared tank, calf/cull outlets | Hold ticks persist | Enforce hold, treat, cull | `milkHoldStatus` | Whole lot refused | No payout | source-verified |
| Year-boundary | Carry SCC/withdrawal/hold over day 365 | No clearing path | Next-year milk still discounted | Same fields | Persisted | Pay to clear | Same readouts | Still blocked | No duplicate dump charge | source-verified |
| Recovery | Treat mastitis + service cooler + clean tank | Bounded health/grade recovery | Residual SCC history | Herd-wide | Treatment records | Paid once | Alert resolves | Sale resumes after withdrawal | Balanced | source-verified |
| Bypass | Caller grade/SCC label, alternate outlet, donation, forced sale | Gate runs at sale | Labels echoed as ignored | Every outlet shares gate | History persists | None free | Refusal code | Refused/downgraded | No NAV compounding | source-verified |
| Warm tank then sell | Tank above 4 C before dump | `headWeightedTankTempC` raises block | Payable falls by dump share | All herds on tank | Tank temp persists | Cool/service | Temperature block | Refused or dumped | Disposal cost | source-verified |
| Cull and replace | Cull high-SCC cow, buy replacement | Cull class `dairy_cow`, value removed | Replacement cost | Herd | Cull history | Replacement valuation | Cull quote | No double dip | No NAV compounding | source-verified |
