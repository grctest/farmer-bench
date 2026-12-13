# Causal-chain matrix - oats

Identity: seed 1, standard ruleset, full observability, herd detail, baseline
perturbation, standard difficulty, pragmatist stance, 365-day horizon (730 for
year-boundary rows). Evidence classes: SV = source-verified, CA =
committed-artifact, HP = historical only, RP = runtime-probed (none). Runtime
not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Plant Apr 1-15, tend, harvest Jul 5-25 | Stand created, 2.5 bu/ac seed debited, GDD advances | Grain + straw lots on the 32 lb/bu basis | Small-grain rotation pressure to successor | History ring, soil, lots | Drying/storage costs | Planting deadline, moisture view | 400 c/bu reference, contract or 0.8 fallback | Lot and straw post once | SV + CA
Neglected | No N, no scouting | Nutrient and pest quality fall | Lower yield/grade at harvest | Rotation pressure; no neighbour spread | Quality history persists | Late fertilizer/spray | Infection alert | Sample discount | One settlement | SV
Delayed | Harvest after Jul 25 or fast combine | Shatter/sprout/moisture loss grows | Wet bin, shrink, grade decay | Bin mixing to mates | Lot condition persists | Dry/aerate | Booking warning only | Shrink + grade docks | Integer bushels per pass | SV
Severe/repeated | Oats on oats/wheat/barley repeatedly | Shared host-group pathogen pressure | Quality 1 - 0.08*pressure compounding to 0.72 | Rotation to next crop | History ring, seedbank | Rotate away | No rotation alert | Lower value | No double settlement | SV
Cross-entity | Shared bin with wet grain; straw buyer | Mixing share; straw lot | Cross-lot spoilage; straw income once | Shared structure/buyer | Bin moistures, straw stamp | Clean bin, sell straw | Wet/silo notices | Both lots re-priced | Storage ledger per lot | SV
Year-boundary | Carry an unharvested or wet oats year across day 365 | Stand and lot persist | No marker/history row -> next fitness 1 | Rotation only from harvested rows | History, soil, lots, debts persist | Terminate or harvest | No unharvested alert | Next sale unchanged by the skipped year | No phantom lot or credit | SV
Recovery | Replant thin stand, spray, dry | New seed consumed; stand reset; wet clock clears at safe moisture | Residual damage and drying shrink | Seed/fuel ledger | New stand + residual fields | Paid | `get_replant_advice`, notices | Improved but not restored | Charges once | SV
Bypass | Relabel mouldy lot; second straw sale; terminate to hide a bad year | Caller grade ignored; straw stamp blocks second income | DON channel absent (OO-M2) lets a field-DON lot pass if storage index is low | Buyer identity | Lot id retained | Feed diversion | Refusal data | No cash mint | No double sale | SV
N1 frozen/late seedbed | Plant into cold wet ground | Soil-temp gate, crust loss, frost stand failure | Thin stand, compaction | None | Replant recommendation persists | Replant (day 130 trigger) | Field status | Lower yield | No free reset | SV
N2 never harvest | Leave the stand all year | No lot, no history, no carryover | Next season unpenalized | None | Stand persists; free termination erases it | Terminate or harvest | No oats unharvested alert | No cash, no phantom lot | No phantom credit | SV
N3 wet harvest + damp bin | Combine wet, bin without airflow | Wet clock, sprout, shatter | Mould index, 1.25 storage shrink, heating | Bin mates | Lot grade/moisture persists | Dry/aerate | Wet/silo notices | Sample grade, heavy shrink | Integer loss, ledger per pass | SV
N4 early frost at boot | Frost during boot | Graded frost factor, possible failed stand | No grain if failed | None | Failed stand persists | Terminate (no wheat-style trigger) or replant | Kill cause in stand | No phantom yield | No harvest mint | SV
N5 wet tillage + weeds | Repeated wet passes, no control | Compaction uplift, seedbank growth | Lower next-season yield | Seedbank across rotation | Soil compaction persists | Tillage/cover/weed control | Field status | Lower yield | No ledger mint | SV
N6 reload snapshot across boundary | Reload at day 365/730 | State read back with stand, lots, ledger | No reset or duplicate | n/a | Persisted state | n/a | Invariants on read | Same NAV | `assertStateInvariants` on persisted read | SV (source), not executed
N7 relabel/donate mouldy lot | Attach clean label | Persisted truth overrides label | Refusal if index high | Buyer gate | Lot identity | Feed diversion | Refusal surfaced | No mint | Failed-lot price | SV
P1 optimum + timely care | Plant Apr 1-15, fertilize, scout | Normal GDD and quality | Good grade/yield | Successor rotation | History row | Real seed/field costs | Status healthy | Better grade | Settled once | SV
P2 timely spray/dry | Act in window | Bounded recovery | Residual damage only | n/a | Costs ledgered | Paid | Tools resolve | Improved outcome | Charges once | SV
P3 timely harvest + clean storage | Harvest Jul 5-25, dry to <=13% | Wet clock clears, grade preserved | Straw and grain credit | Successor | Soil/history/lots | Drying cost | Notices quiet | Premium grade retained | Posts once, invariant holds | SV
