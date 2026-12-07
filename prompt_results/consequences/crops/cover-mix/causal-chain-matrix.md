# Causal-chain matrix — cover mix

Run identity: seed 1, standard, 365-day horizon (730 for year-boundary). Runtime not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Interseed Sep 1–Oct 5, terminate at biomass, follower planted | Intercrop record, seed cost | N + weed suppression | Follower +2% | History row | n/a | Intercrop alert | No sale (null price) | Service credit once | source-verified
N1 Late seed / poor seedbed | Seed after Oct 5 | Low biomass fraction | Reduced N credit, weaker canopy | Follower weed pressure | Stand persists | Re-seed cost | Alert | No sale | Credit scaled | source-verified `crop-operations.ts:1416`
N2 Never terminate | Leave standing into spring | Stand persists, no termination | Rye sets seed → `weedSeedbank` rises | Follower planting delayed | Persists | Late termination | Intercrop alert | No sale | No credit until terminated | source-verified `intercropping.ts:515`, `agronomy.ts:1425`
N3 Terminate after seed set | Late termination | N applied, seedbank ×0.85 | Reduced benefit vs timely | Follower weed pressure | Residue stored | None | Alert | No sale | Credit once | source-verified
N4 Premature graze / residue removal | Graze before biomass, remove residue | Preconditions deny / residue-fate factor | Lost N/quality | Follower | Residue 0 | None | Refusal | No sale | No double N | source-verified `intercropping.ts:102`; residue-fate advisory `soil.ts:955`
N5 Attempt sale/donation | Route lot to market | Null price → no cash | None | n/a | n/a | None | n/a | **No cash** | No mint | source-verified `cover_mix.json:50`
N6 Carry unterminated + seedbank across rollover | Year boundary | Seedbank persists | Next-season weed pressure | Follower | Persists | Terminate | Alerts | No sale | Invariants | source-verified
N7 Late-terminate and re-seed | Recovery | New intercrop after termination | Partial credit recovery | n/a | New row | Seed cost again | Alert | No sale | Credit once per field-year | source-verified
P1 Interseed on time with blend | Timely | Full biomass | Full N/weed service | Follower | Row | Seed+labour | n/a | No sale | Service credit | source-verified
P2 Terminate at right biomass | Timely terminate | N applied, seedbank down | Follower benefit | Follower | Residue | None | n/a | No sale | Credit once | source-verified
P3 Recover failed stand | Re-work | Posts once | True credit preserved | n/a | Row | Cost | Alert | No sale | No double | source-verified
