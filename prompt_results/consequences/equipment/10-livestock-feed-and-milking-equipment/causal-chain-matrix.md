# Causal-chain matrix - livestock feed and milking equipment

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
B1 baseline | opening herd is layers; no dairy assets | no milking chain | n/a | n/a | n/a | buy cows, parlor, tank, mixer, tractor | bootstrap readout | n/a | opening ledger balanced | source-verified
N1 wrong/contaminated TMR | mix a bad ration (overdue mixer or contaminated feed) | 10% ration-output debit, feed-hazard health factor | herd-wide intake/health loss | whole herd | ration lot setting persists | re-mix, calibrate, vet | herd health alerts | milk grade lower | one mix charge | source-verified
N1b bootstrap text | follow `dairyBootstrapPath` step 4 | `mix_tmr` refuses without a tmr_mixer | blocked chain | n/a | n/a | buy the mixer | reason names tmr_mixer | n/a | no post | source-verified (F-10-01)
N2 missed milkings | skip sessions | -15% per missed session, SCC/mastitis rise | tank grade falls, processor refusal | herd -> tank -> buyer | SCC persists | treat, resume schedule | tank and health alerts | milk discounted/refused | one settlement | source-verified
N3 cooling failure | tank unserviced through a hot spell | temperature rises toward 9 C full-dump | milk dumped | all milk in the tank | temperature history | cool, repair, service | `tankDumpNotice` | zero payable + disposal | dumped-milk loss once | source-verified
N4 break | mixer/parlor/tank breaks mid-workflow | work pauses, asset out of service | missed milking/feed window | crew capacity | repair debt persists | repair/parts/downtime | pause notice | machine quote lower | repair once | source-verified
N5 stale config/unqualified operator | wrong cooler capacity or untrained hand | gate rejects or grade debit | lower milk value | n/a | stamps persist | calibrate, train | refusal reason | n/a | no post | source-verified
N6 year boundary | carry SCC, spoilage, debt | none reset | next-season refusal | next season | persists | treat/repair | year-stamped notices | older machine lower | no reset | source-verified
N7 repair then resell | repair and sell/pledge | post-repair quote; lien guard | n/a | n/a | history | auction | n/a | no NAV compounding | net after fees | source-verified
N8 dump diversion | route dumped milk to donation/feed/another buyer | shared gate refuses; zero payable at every outlet | none | outlets | persisted block | lawful disposal | refusal code | no cash mint | disposal once | source-verified
N9 herd incident + spill | parlor/tank incident | `consumeDairyIncidentTick` holds 0.5 kg milk, -0.2 health/point, grade write-down cap 0.5 | residual severity decays | herd and tank | history bounded 8 | `manage_dairy clean_spill/repair_fire` 600c/point | incident notice | refusal until cleared | once-keyed | source-verified
R1 recovery | correct ration, timely milking, serviced cooler | better grade, lower spoilage | bounded | n/a | history | paid | receipt | improved | once | source-verified
X1 bypass | caller grade/price, herd replacement, sale | labels ignored; herd stamps carried on replacement (`migrateHerdHealthStamps`) | none | outlets | stamps persist | treat | refusal | no premium | no mint | source-verified
P1 positive | calibrate mixer, service thermostat, set parlor | full component quality, cooler capacity restored | lower dump share | n/a | calibration stamp | worker hours | status | higher milk value | worker hours accrued | source-verified
