# Causal-chain matrix - honey bees

**source-verified** unless marked; no runtime probe. Colony ids `B-<n>` come from persisted allocation.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Establish, feed, treat within withdrawal, requeen | Healthy colony, syrup reserve | Pollination benefit, honey lot | None | Colony + high-water | Real feed/dose cost | Clean alerts | Honey grade A | Balanced | source-verified |
| Neglected | Withhold syrup through dearth/winter | Feed deficit rises | Starvation health loss, population decline | Nearby colonies (weak forage) | Deficit/ticks persist | Feed | Starvation notice | Less honey | Feed cost | source-verified |
| Delayed | Skip mite treatment past threshold | Mite load > 50% | Health debit 0.5/tick, weaker colony | Spread pressure | Mite persists | Treat (withdrawal) | Mite warning names gate | Lower grade/value | Treatment cost | source-verified |
| Severe/repeated | Mites + queenless + winter deficit | Population falls weekly | Winter loss | Apiary-wide | High-water retained | Requeen, feed, split | Winter risk band | Contract cancellation | Deposit refund once | source-verified |
| Cross-entity | Place hives near bloom spray | Drift exposure health loss | Tainted honey, contract breach | Neighbour beekeepers, buyer | Taint persists | Reposition, clean storage | Drift/smoke alerts | Grade C/processing | Lower price | source-verified |
| Year-boundary | Carry mites/taint/winter loss over 365 | No reset | Next-season colonies weak | Same ids/high-water | Persisted | Pay to recover | Same readouts | Discounted | No id reuse | source-verified |
| Recovery | Treat, feed, requeen, split | Bounded health gain | Residual taint/mite history | Apiary | Records | Paid once | Alerts resolve | Valid contract delivery | Balanced | source-verified |
| Bypass | Relabel honey, alternate buyer, donation, processing | Grade/buyer gate read state | Caller label only lowers | Every outlet | History | None free | Refusal/discount | No premium mint | No NAV compounding | source-verified |
| Hive sale | Sell a live hive | Colony removed, value credited | Id retired via high-water | N/A | High-water persists | Sale settles once | N/A | Cash received | No phantom premium | source-verified |
| Hive sale bypass | Sell a hive while honey is under withdrawal or buyer is suspended | Sale still proceeds (BE-01) | Value realized despite gate | N/A | History | Manual restraint only | No refusal | Accepted (gap) | Cash posted | source-verified |
| Dead colony | Dispose a dead colony | Write-off to losses | Id retired | N/A | High-water persists | No sale | N/A | No cash | Apiary credit | source-verified |
