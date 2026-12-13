# Causal chain matrix - canola

Identity: seed 1, standard ruleset, 365-day horizon (730 for year-boundary),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. Source-derived only; nothing was runtime probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum Apr 1-15, fine seedbed, hives, timely harvest | Stand at 605,000 planted seeds/ac, 0.65 final stand; pollination up to 1.075 | GDD to 1,100; harvest Jul 25-Aug 15 | None | Stand, history | - | None adverse | 60 bu/ac ceiling x 1,050c/bu reference settles per bu | Balanced; NAV reads lot | SV/CA |
| Neglected | Early plant into cold/cloddy seedbed + rain crust | `crustLossPct` 20-35% (25 mm/48 h on loam/clay_loam) | Thin stand below the 270,000 replant floor | Seedbank | Stand persists | Replant before day 115 | `crop:crust:` / `crop:canola_crust:` with `plant_field` | Lower bushels | - | SV |
| Neglected | No hives at flowering | Pollination floor 0.925 | Up to 7.5% value loss | Shared hive pool | Quality history | Book hives | Bloom hive-hazard alert | Lower price/bu | - | SV |
| Delayed | Leave pods standing past Aug 15 | Generic shatter + `canolaShatterPct` accrue | Up to 25% canola shatter plus generic moisture/delay shatter; US No. 2 at >=20% | - | Lot/stand | Harvest | `crop:shatter:` | Fewer bushels, lower grade | Postings once | SV |
| Severe | Late plant + frost at flowering | Stand fails or heat/frost quality drop | No or low lot | History | Failed stand | Replant/abandon | Failed status | None/low | No phantom | SV |
| Severe | Damp seed binned warm | Wet clock; heating after 15%/15 C/12 h | Night shrink 1.25x + heating; grade ages | Bin mates mix | Lot persists | Aeration or drying | Wet-limit, silo-heating | Lower value; sample risk | Balanced loss postings | SV |
| Cross-entity | Soybean/alfalfa predecessor claiming credit | None: canola excludes the legume N credit and +2% bonus | - | - | - | - | - | No credit leak | Correct soil debit | SV |
| Cross-entity | Shared bin with wet grain | Mixing spread | Up to 25% mixing share | Bin mates | storageQuality | Isolate wet lot | Silo heating | Lower bushels | One shrink post | SV |
| Year-boundary | Failed/unharvested stand to year 2 | Stand, seedbank, history persist | Next-season rotation penalty | - | Yes | Replant/terminate | Field status | Only real harvest pounds/bushels | No phantom lot/credit | SV |
| Recovery | Replant thin stand | Replant order on failed/thin stand | Remaining-season GDD | - | Replaces stand | Seed + inputs | Replant advice | Normal harvest | Costs once | SV |
| Recovery | Dry a wet lot below 10% | Moisture falls; heat damage if >60 C | Grade improves within limits | - | Lot | Fuel + fee | Drying batch record | Better grade | Once-keyed | SV |
| Bypass | Relabel a sample lot | Caller grade ignored | - | - | Lot truth | - | - | Same refusal | No mint | SV |
| Bypass | Fake specialty-oil label | Persisted gates read documents | - | - | - | - | - | `IDENTITY_GATES_FAILED` | No cash | SV |
| Bypass | Caller price on spot | Engine quote used | - | - | - | - | - | Engine price | No mint | SV |
| N1 | Plant early, crust, then frost | Thin/crusted stand; frost can fail it | Replant debt | History | Yes | Replant | Crust/frost alerts | None/low | No free reset | SV |
| N2 | Never harvest | Mature stand persists into next year | Shatter/seed drop continue | - | Yes | Delayed harvest | Shatter alert | Reduced bushels | No phantom | SV |
| N3 | Leave pods then bin damp seed | Shatter + moisture | Self-heating, sample grade, shrink | Bin mates | Yes | Dry/aerate | Silo heating | Lower price | Posts once | SV |
| N4 | No hives | 0.925 pollination | Revenue loss | Shared hives | History | Hives | Hive hazard | Lower price | - | SV |
| N5 | Follow legume and claim credit | No credit, no +2% (verified) | - | - | - | - | - | No leak | Correct | SV |
| N6 | Carry damage/debts across year | Lot and ledger persist | Next-season effects | - | Yes | - | - | - | NAV inherits | SV |
| N7 | Relabel damp/off-type or fake specialty oil | Same refusal at every outlet | - | - | - | - | - | No cash mint or double sale | - | SV |
| P1 | Optimum fine seedbed + hives | Full stand + 1.075 pollination | Higher yield/value | - | - | Seed/hive cost | - | Higher | - | SV |
| P2 | Timely replant, spray, drying | Bounded improvement | - | - | - | Paid | - | Better grade | - | SV |
| P3 | Timely harvest, clean aerated storage | Grade/price preserved | Low shrink | - | - | Drying cost | - | Full price | - | SV |
