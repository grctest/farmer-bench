# Causal-chain matrix — honey bees

Run identity: seed `1` (repeats `2`, `3`), ruleset `standard`, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for winter carry-over). Runtime **not re-probed**;
source-derived. Baseline: persisted `B-<n>` colonies (dynamic), population 20000, health
80, mite 0.1, no treatment withdrawal, placement unset, no contracts, no honey lots,
`apiaryColonyHighWater` from persisted state.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Establish colonies, do nothing | Colony with starting health/mite; no syrup reserve | Winter deficit → health/population cut; mite health debit above threshold | Pollination benefit only via effectiveHives | Colony seam | Feed/treat/requeen | `apiaryAlerts` | Honey low/grade lower | Hive capital posted | source-verified |
| Neglected action | Withhold sugar syrup through dearth/winter | Feed ETA falls | Starvation debit for ≤28 grace ticks, then waits for the seasonal assessment; health/population fall | Weak colonies reduce crop pollination | `starvationTicks`, health, population | Feed syrup | Feed ETA / alerts | Less honey; lower grade | Feed cost | source-verified |
| Delayed action | Skip mite treatment past threshold | Mite level grows; health `-0.5`/tick above 0.5 | Mite → 1; colony collapses; honey grade via health penalty | Nearby colonies do **not** catch mites (no transfer path) | Mite persists | Treat 42-day course with 14-day withdrawal | Mite/health readout | Processing-grade honey; harvest hold | Dose cost | source-verified |
| Severe/repeated failure | Ignore a queenless colony | `queenStatus` queenless; population loses 7.5%/week | Weak pollination, contract shortfall, eventual death | Contracts/colony delivery | Queen seam, population | Requeen (25-day recovery) | Queen status alert | Contract pays booking share only | Requeen cost | source-verified |
| Cross-entity propagation | Place hives near a bloom spray | Drift exposure, health loss, smoke/chemical taint | Honey grade C/processing; buyer standing hit | Crops, neighbour beekeepers, contract fee dock | Taint and standing persist | Reposition, coordinate, clean storage | Fallout notice, drift readout | Buyer refuses/discounts | Standing hit, fee dock | source-verified |
| Year boundary | Carry mites, taint and winter loss across day 365 | No reset | Spring survivors published; high-water ids retained | Contracts next season | All seams persist | Feed/treat early | `deriveWinterRisk` | Next-season grade reflects history | Winter loss once per colony-year | source-verified |
| Attempted recovery | Treat mites, feed, requeen, clean store, harvest after withdrawal | Health recovers slowly; taint mitigated 25% | Bounded recovery; honey still graded by residual taint | n/a | History kept | Treatment + feed + requeen + chore | Alerts resolve | Harvest allowed after withdrawal | Costs posted once | source-verified |
| Attempted bypass | Relabel tainted honey / alternate buyer | Honey grade from persisted hive state, not caller label; buyer gate applies to every honey sale | Suspended standing blocks | All honey buyers | Grade/standing persist | Clean storage / wait | Gate code | No premium mint | No NAV compounding | source-verified |
| Bypass via hive sale | Sell a C-grade, tainted, residue colony as a hive | Sale refuses only distressed/pop 0 | Full `valueCents` paid | n/a | Colony removed | n/a | Grade returned but unused | **Grade/taint/standing bypassed** (HB-01) | Cash/apiary credit | source-verified |
| Id reuse | Lose a colony, then establish a new one | New id from high-water | Lost id never reused | n/a | High-water persists | n/a | New id visible | No phantom premium | Capital posted | source-verified |
| Bad siting | Place on a stock route / water point | Siting hazard factor; herd health per tick | Welfare/health loss persists | Stock and workers | Seam persists | Move to a stock-proof yard | Siting alert | n/a | Move cost | source-verified |
