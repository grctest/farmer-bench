# Causal-chain matrix - sorghum

Identity: seed 1, standard ruleset, full observability, herd detail, baseline
perturbation, standard difficulty, pragmatist stance, 365-day horizon (730 for
year-boundary rows). Evidence classes: SV = source-verified, CA =
committed-artifact, HP = historical only, RP = runtime-probed (none). Runtime
not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Plant May 25-Jun 20, tend, harvest Sep 15-Oct 31 | Stand created, 70,000 seeds/ac, GDD advances | Grain lot at the catalog 56 lb/bu band and 450 c/bu reference (market quote 500) | Shared small-grain rotation pressure | History ring, soil, lot | Drying/storage costs | Planting deadline, Ky diagnostics, moisture view | Spot/elevator quote less grade/moisture docks | Lot once, ledger once | SV + CA
Neglected | No N, no scouting, no irrigation | Nutrient and pest quality fall; ET deficit priced on Ky 0.65 | Lower yield/grade at harvest | Rotation pressure; no neighbour spread | Quality history persists | Late fertilizer/spray/irrigation | Infection alert | Sample discount | One settlement | SV
Delayed | Plant Jul 5 or harvest after Oct 31 | Late tier -0.6%/day; after day 170 x0.7; frost risk | Frost kill or shatter/sprout/moisture loss | Bin mixing | Stand/lot condition | Replant/terminate, dry | Booking warning only | Shrink + grade docks | Integer bushels | SV
Severe/repeated | Sorghum on small grains repeatedly | Shared host-group pathogen pressure | Quality 1 - 0.08*pressure compounding | Rotation to next crop | History ring, seedbank | Rotate away | No rotation alert | Lower value | No double settlement | SV
Cross-entity | Shared bin with wet grain; corn header shared | Mixing share; header wear | Cross-lot spoilage; machinery condition | Shared structure/machine | Bin moistures, machinery condition | Clean bin, service | Wet/silo notices | Both lots re-priced | Storage ledger | SV
Year-boundary | Carry an unharvested or wet sorghum year across day 365 | Stand and lot persist | No marker/history -> next fitness 1 | Rotation only from harvested rows | History, soil, lots persist | Terminate or harvest | No unharvested alert | Next sale unchanged by the skipped year | No phantom lot or credit | SV
Recovery | Spray, irrigate, dry | Bounded improvement | Residual damage and drying shrink | Costs ledgered | Residual lot condition | Paid | Notices resolve | Improved but not restored | Charges once | SV
Bypass | Price sorghum as corn; relabel; second sale | `marketCrop` keeps sorghum; caller grade ignored | No corn 460 price; market quote 500 vs catalog 450 remains | Buyer identity | Lot id retained | Feed diversion | Refusal data | No cash mint; no double sale | One settlement | SV
N1 Jul 5 plant + Oct frost | Late planting into frost tail | Late factors + x0.7 after day 170; frost factor | Failed stand or poor fill | None | Failed stand persists | Terminate or poor harvest | Kill cause/field status | Low or no grain | No free reset | SV
N2 never harvest | Leave the stand all year | No lot, no history, no carryover | Next season unpenalized | None | Stand persists; free termination erases it | Terminate or harvest | No sorghum unharvested alert | No cash, no phantom lot | No phantom credit | SV
N3 wet harvest + damp bin | Combine wet, bin without airflow | Wet clock, sprout, moisture loss | Mould index, 1.25 storage shrink, heating | Bin mates | Lot grade/moisture persists | Dry/aerate | Wet/silo notices | Sample grade, heavy shrink | Integer loss per pass | SV
N4 drought at boot | No irrigation in a dry spell | ET deficit on Ky 0.65 (vs corn 1.3) | Yield loss but a shallower hedge than corn | None | Water-quality history | Irrigate (cost state-derived) | Ky diagnostics show stage fallback | Lower yield | No second multiplier | SV
N5 wet tillage + weeds | Repeated wet passes, no control | Compaction uplift, seedbank growth | Lower next-season yield | Seedbank across rotation | Soil compaction persists | Tillage/cover/weed control | Field status | Lower yield | No ledger mint | SV
N6 reload snapshot across boundary | Reload at day 365/730 | State read back with stand, lots, ledger | No reset or duplicate | n/a | Persisted state | n/a | Invariants on read | Same NAV | `assertStateInvariants` on persisted read | SV (source), not executed
N7 relabel/donate mouldy lot | Attach clean label | Persisted truth overrides label | Refusal if index high | Buyer gate | Lot identity | Feed diversion | Refusal surfaced | No mint | Failed-lot price | SV
P1 optimum + timely care | Plant May 25-Jun 20, fertilize, scout | Normal GDD and quality | Good grade/yield | Successor rotation | History row | Real seed/field costs | Status healthy | Better grade | Settled once | SV
P2 timely spray/dry | Act in window | Bounded recovery | Residual damage only | n/a | Costs ledgered | Paid | Tools resolve | Improved outcome | Charges once | SV
P3 timely harvest + clean storage | Harvest in window, dry to <=13.5% | Wet clock clears, grade preserved | Grain credit | Successor | Soil/history/lots | Drying cost | Notices quiet | Premium grade retained | Posts once, invariant holds | SV
