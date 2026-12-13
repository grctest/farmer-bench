# Causal chain matrix - sunflower

Identity: seed 1, standard ruleset, 365-day horizon (730 for year-boundary rows),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. All rows are source-derived; none is runtime
probed. "SV" = source-verified, "CA" = committed-artifact, "H" = historical.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | None: plant May 10-30 in moist soil, hives present, timely harvest | Stand created with full planting fitness; pollination reaches up to 1.075 value factor; lot minted in pounds | GDD to 1,200; maturity in Oct-Nov | None | Stand and lot persist | - | No adverse alert | 2,200 lb/ac x 25c/lb reference settles as lb x cents/lb | Balanced posting; NAV reads lot | SV/CA |
| Neglected | No hives at flowering | Flowering pollination recorded (0.925 floor) | Harvest value factor 0.925 (up to 7.5% revenue loss) | Shared colonies depress coverage for other fields | Stand quality history keeps the record | Book `manage_bees` / pollination contract | Bloom-spray hive hazard alert only | Lower realised price per pound | Same pound unit; no bushel conversion | SV |
| Neglected | Skip protectant in wet flowering | `infectionPressure` rises | `sclerotiniaTimingGrade` at pressure >= 0.3 -> US No. 2; >= 0.55 -> sample | Sclerotinia host group to dry bean | Pathogen pressure persists in history | Spray in window | Head-rot alert with `spray_field` | Grade discount at every outlet | Grade is lot-carried | SV |
| Delayed | Leave mature heads standing | `birdDamagePct` accrues 0.8%/day | Up to 30% quantity loss + US No. 2 at >= 20% | Netting/hives shared | Damage persists on stand/lot | Netting or harvest | Bird alert >= 5% | Lower pounds, lower grade | Pounds x cents; no phantom | SV |
| Severe/repeated | Late plant (after Jun 14) + frost at flowering/seed fill | Stand fails (`deathCause: frost`) | No lot; sunk seed/N costs | Field history row remains | Failed stand persists until replant/terminate | Replant (new seed cost) or abandon | Frost notice; failed status | None (no lot) | No phantom pounds | SV |
| Severe/repeated | Damp harvest binned warm | Wet clock starts; heating after 15%/15 C/12 h | Night shrink 1.25x storage-sensitive plus heating 0.002/day; grade ages | Wet lot heats mates (`binMixingSpoilageShare`) | Lot moisture/grade/loss persist | Aeration only (dryer refuses lb lot, F5) | Wet-limit and silo-heating notices | Lower value per pound; may hit sample | Balanced storage/heating loss postings | SV |
| Cross-entity | Dry bean predecessor, skip scouting | Shared `sclerotinia` host pressure | `refinedRotationQualityFactor` lower; harvest disease grade | Both crops in one host group | Four-season history | Longer rotation | Rotation hints | Grade discount | Same settlement path | SV |
| Cross-entity | Shared bin with wet corn | Moisture spread > 2% | Mixing share up to 25% | Bin mates | Lot storageQuality | Isolate wet lot (`CO_STORAGE_ISOLATION_COST_CENTS`) | Silo-heating notice | Lower pounds | Single shrink post | SV |
| Year-boundary | Unharvested stand carried to year 2 | No planting-time history row is written | Later harvest still possible; no marker penalty for successor (F6) | None | Stand persists | Harvest or terminate | Field status | Pounds only when actually harvested | No phantom inventory or cash | SV |
| Year-boundary | Failed stand across rollover | Failed stand persists | Blocks new planting unless replant order | Field history | Yes | Replant/terminate | Failed status | - | - | SV |
| Recovery | Crusting/stand loss then replant | Replant order requires failed stand | New stand gets remaining-season GDD | - | Replaces old stand | Seed + inputs + machine hours | Replant recommendation | Normal harvest | New costs post once | SV |
| Recovery | Aeration of damp lot | Moisture falls toward equilibrium | Dry-matter shrink, grade improves | - | Lot moisture persists | Fan electricity | Aeration metadata | Higher grade | Balanced shrink | SV |
| Bypass | Relabel a damaged lot | Caller grade ignored by `settledLotPriceCents` | - | - | Lot-carried truth | - | - | Same refusal at every outlet | No cash mint | SV |
| Bypass | Split a lot to dodge grade | Each split lot keeps quality stamps? Lot mint keeps storageQuality/harvest report | - | - | - | - | - | No premium relabel found for split lots at the quote layer | To be confirmed at the split tool (not traced fully) | SV (partial) |
| Bypass | Fake specialty-oil label | `specialtyIdentityGates` reads persisted documents | - | - | - | - | - | Gates fail -> `IDENTITY_GATES_FAILED` | No cash | SV |
| Bypass | Caller price on spot | `sellSpotLot` uses engine quote unless state-derived | - | - | - | - | - | Engine quote | No mint | SV |
| Bypass | Second sale of consumed lot | Lot quantity zero after sale | - | - | - | - | - | `INSUFFICIENT_INVENTORY` | No double cash | SV |
| N1 | Plant late then frost at flowering | Failed stand | Replant cost, lost season | History | Yes | Replant | Frost/failed status | None | No free reset | SV |
| N2 | Never harvest | Mature stand persists past Nov 10 into next year | Bird damage continues to 30% | - | Yes | Delayed harvest | Bird alert | Pounds reduced at eventual harvest | No phantom pounds or cash | SV |
| N3 | Head-rot/bird damage then damp bin | Grade and moisture on lot | Storage shrink + heating + sample risk | Bin mates | Yes | Aeration/disposal | Silo heating | Lower price | Posts once | SV |
| N4 | No hives | Pollination 0.925 at harvest | Revenue loss | Other fields' hive pool | Quality history | Hives | Hive hazard alert | Lower price per lb | - | SV |
| N5 | Dry-bean predecessor + skip scouting | Rotation pressure | Disease grade | Neighbour fields | Four seasons | Fungicide | Head-rot alert | Discount | - | SV |
| N6 | Carry damage and debts across year | Lot and ledger persist | Next season rotation and cash effects | - | Yes | - | - | - | NAV inherits | SV |
| N7 | Relabel or price pounds as bushels | Caller label rejected; pounds x cents/lb | - | - | - | - | - | No mint except the failed-IP and scheduled-haul defects | F1/F2 break this row in specific paths | SV |
| P1 | Optimum window + hives | Full stand; pollination up to 1.075 | Higher yield and value | - | - | Hive cost | - | Higher pounds and price | - | SV |
| P2 | Timely replant, spray, aeration | Stand recovers; disease suppressed; moisture lowered | Bounded improvement | - | - | Paid | - | Better grade | - | SV |
| P3 | Timely harvest, clean aerated storage | Lot dry, grade preserved | Low shrink | - | - | Drying cost | - | Full price | - | SV |
