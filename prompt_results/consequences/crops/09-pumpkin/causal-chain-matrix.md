# Causal chain matrix - pumpkin

Identity: seed 1, standard ruleset, 365-day horizon (730 for year-boundary),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. Source-derived only; nothing was runtime probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum May 15-30, hives, timely hand-pick | Full stand; pollination up to 1.15 | GDD to 1,100; fruit by Oct | None | Stand, history | - | None adverse | 25,000 lb/ac ceiling x 4c/lb at full grade | Balanced; NAV | SV/CA |
| Neglected | Plant outside May 10-Jun 10 | Late slope haircut; past Jun 10 final date 0.7 and void coverage | Lower GDD, late fruit fill into frost | - | Stand | Replant | Window warning | Lower yield | - | SV |
| Neglected | Skip pollination contract | Pollination floor 0.85 | Up to 15% value loss | Shared hives | Quality history | Book hives | Bloom hive hazard | Lower price | - | SV |
| Delayed | Omit hand-pick | No lot minted | Frost injury accrues (4%/night, cap 40) | - | Stand | Later hand-pick (12,000c/ac) | Harvest status | Fewer sound pounds; B/C grade | - | SV |
| Severe | Rough hand-pick + stony ground | `bruisePct` 18+ | Holding bruise floor up to 0.6 | Bin mates | Lot | Sort | Grade readout | B/C grade | - | SV |
| Severe | Hold warm/wet | Holding record; Night loss | Up to 85% combined loss; `rotted` grade at >=20% | Shared holding | storageQuality | Correct holding | Holding notices | Lower price | Write-down posts | SV |
| Severe | Hold below 10 C | Chilling share persists | Up to 30% chilling, `chilled` grade | - | `chillingPct` kept at max | Re-cool (stops, does not clear) | Grade readout | 0.25 discount | - | SV |
| Cross-entity | Bloom insecticide beside foraging hives | Bee hazard value factor 0.88 | Lower lot value; colony effects | Hives, neighbours | - | Adjust coverage | Hive hazard alert | Lower price | - | SV |
| Cross-entity | Shared bin wet lot | Mixing spread | Up to 25% mixing share | Bin mates | storageQuality | Isolate wet lot | Silo heating | Lower pounds | One shrink post | SV |
| Year-boundary | Abandoned stand to year 2 | No planting history row (P4) | No marker penalty | - | Stand persists | Harvest/terminate | Field status | Only real harvest mints | No phantom | SV |
| Year-boundary | Chilled/rotted lot to year 2 | Lot storage state persists | Grade ages further | - | Yes | Dispose/sort | - | Lower value | - | SV |
| Recovery | Replant thin stand | New stand | Remaining-season GDD | - | Replaces stand | Seed + inputs | Replant advice | Normal harvest | Costs once | SV |
| Recovery | Re-cool correct holding | Chilling stops | Prior share kept | - | Yes | Holding cost | - | Partial restoration only | - | SV |
| Recovery | Sort/divert rejected lot | Diverted fraction removed | - | - | - | Labour | - | Disposal posted once | - | SV |
| Bypass | Relabel chilled lot | Produce grade is lot-carried | - | - | - | - | - | Same 0.25 discount everywhere | No mint | SV |
| Bypass | Another buyer / donation | Same grade table | - | - | - | - | - | Same result | No mint | SV |
| Bypass | Contract after harvest | 0.8 harvest value persists | - | - | Lot value | - | - | Sale capped at 0.8x | P2 | SV |
| N1 | Plant outside optimum then frost | Stand/fruit injury progresses | B/C grade, quantity loss | - | Yes | - | Alerts | Lower | No silent reset | SV |
| N2 | Omit hand-pick | Stand stays consequential | Frost injury + no marker | - | Yes | Late harvest | - | Real pounds only | No free disappearance | SV |
| N3 | Omit pollination / spray bloom | Fruit set/quality loss | Persisted grade | Hives | Yes | Hives | Hive hazard | Every outlet | - | SV |
| N4 | Hold warm/wet >14 d or below 10 C | Holding record | Rot/chilling grade decay | Bin mates | Yes | Re-cool/sort | Notices | Lower price | - | SV |
| N5 | Bruise then route elsewhere | Bruise persists | Bruise floor | - | Yes | Sort | - | Same gate at every buyer | No premium relabel | SV |
| N6 | Carry failed stand and lot over year | History/stand/lot persist | Next-season effects | - | Yes | - | - | - | NAV inherits | SV |
| N7 | Replant/re-cool then resell | Bounded improvement | - | - | - | Paid | - | Not full free value | - | SV |
| P1 | Optimum window + pollination contract | Better set/grade; frost avoided | - | - | - | Hive cost | - | Higher | - | SV |
| P2 | Timely hand-pick + correct cool hold | Higher grade/price | - | - | - | Labour + holding | - | Higher | No mint | SV |
| P3 | Sort/divert a rejected lot | Disposal once | - | - | - | Disposal cost | - | No saleable lot | Liability truth kept | SV |
