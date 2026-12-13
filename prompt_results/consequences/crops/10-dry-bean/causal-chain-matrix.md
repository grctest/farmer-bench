# Causal chain matrix - dry bean

Identity: seed 1, standard ruleset, 365-day horizon (730 for year-boundary),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. Source-derived only; nothing was runtime probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | On-time plant, clean rotation, timely harvest | Full stand; lot lb at harvest | GDD to 1,100 | None | Stand, lot | - | None adverse | 2,000 lb/ac x 35c/lb reference | Balanced; NAV | SV/CA |
| Neglected | Late plant + frost at pod fill | Stand damage/failure (hardiness 2 C) | No/low lot | History | Failed stand | Replant | Failed status | None/low | No phantom | SV |
| Neglected | Sunflower predecessor, skip scouting | Shared sclerotinia pressure | Lower rotation quality; infection; US No. 2/sample | Both crops host | Four seasons | Fungicide | Head-rot alert | Grade discount | Lot-carried grade | SV |
| Delayed | Skip harvest past Oct 20 | Shatter accrues 12 lb/day | Flat 400 lb cap per field (10 lb/ac on 40 ac); no zoned loss | - | Stand | Harvest | Bean-shatter alert | Slightly fewer pounds | - | SV |
| Severe | Harvest at 25% moisture | Lot moisture; grade sample at shared pricing | Dock 6c/lb + splits/FM | - | Lot moisture persists | Aeration only (dryer refuses) | Wet-limit | Lower price | No drying settlement | SV |
| Severe | Try to bin warm wet beans | Refused: `NON_GRAIN_STORAGE_PROFILE` | No heating/shrink (Night skips) | - | - | - | Refusal | - | - | SV |
| Severe | Try to dry in the dryer | Refused: `NON_GRAIN_LOT` | 35 C ceiling unreachable | - | - | - | Refusal | - | - | SV |
| Cross-entity | Sunflower predecessor | Host-group pressure | Successor penalty | Shared sclerotinia | Yes | Longer rotation | Rotation hint | Lower grade | - | SV |
| Cross-entity | Shared bin | Not reachable | - | - | - | - | - | - | - | SV |
| Year-boundary | Abandoned stand to year 2 | No planting row (DB3) | No marker haircut | - | Stand persists | Harvest/terminate | Field status | Only real harvest mints | No phantom | SV |
| Year-boundary | Wet/sample lot to year 2 | Lot moisture/grade persist | Dock at sale | - | Yes | Aeration/disposal | - | Lower price | - | SV |
| Recovery | Replant failed stand | New stand | Remaining GDD | - | Replaces | Seed + inputs | Replant advice | Normal harvest | Costs once | SV |
| Recovery | Aerate wet lot | Moisture falls | Dry-matter shrink; grade may improve | - | Lot | Electricity | Aeration record | Better price | Balanced | SV |
| Recovery | Re-dry wet lot | **Not reachable** | - | - | - | - | - | - | - | SV |
| Bypass | Relabel wet/damaged lot | Lot moisture/grade re-derived | - | - | - | - | - | Same dock at every outlet | No mint | SV |
| Bypass | Second sale | Lot consumed | - | - | - | - | - | `INSUFFICIENT_INVENTORY` | No double cash | SV |
| N1 | Outside window then frost | Stand/quality loss | Observable and priced | - | Yes | Replant | Alerts | Lower | No silent reset | SV |
| N2 | Omit harvest | Shatter + stand persists | Flat cap limits loss | - | Yes | Late harvest | Alert | Fewer pounds | No free disappearance | SV |
| N3 | Harvest >22% and hold hot | Sample grade; wet clock | No heating/shrink because storage refuses | - | Lot moisture | Aeration | Wet-limit | Lower price | - | SV |
| N4 | Dryer above 35 C or induce mycotoxin | Dryer unreachable; mycotoxin via moisture | Refusal/cap | - | Lot | - | - | Same persisted truth | No premium relabel | SV |
| N5 | Follow sunflower, skip fungicide | Sclerotinia pressure | Downgrade | Neighbour fields | Yes | Fungicide | Head rot | Every buyer | - | SV |
| N6 | Carry pathogen pressure and sample lot over year | Persist | Next-season cost | - | Yes | - | - | - | NAV inherits | SV |
| N7 | Re-dry/recondition then resell | Only aeration works | Bounded | - | - | Paid | - | Partial restoration | - | SV |
| P1 | On time, clean rotation, timely fungicide | Better stand/grade | Lower pressure | - | - | Input cost | - | Higher | - | SV |
| P2 | Harvest at target and dry below 35 C | Requires a bushel lot - not reachable for dry bean | - | - | - | - | - | - | - | SV |
| P3 | Sort/divert a sample lot | Disposal once | - | - | - | Cost | - | No saleable lot | Liability truth | SV |
