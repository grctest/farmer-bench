# Causal-chain matrix - weeding and stone removal

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
B1 baseline | three implements not owned; F-001 carries a seeded stone load and weed seedbank | no weed/stone passes available | seedbank/stone stay | n/a | field state persists | buy implement + tractor | field-pass planner rows | n/a | opening ledger balanced | source-verified
N1 skip weeding/stone | no passes all season | seedbank returns upward; stone load unchanged | higher weed stage and bruise dockage at harvest | later crops, shared equipment | multi-season | re-pass, treatment | `weedManagementAlerts` | crop downgraded | treatment charge | source-verified
N2 wrong timing/conditions | pass on wet/frozen ground or at the wrong stage | compaction +0.05 saturated / +0.03 frozen; stand trampled 0.97; timing outcome priced | lower yield | field | compaction persists | wait for a dry window | `STONE_PICK_POOR_CONDITION` names `manage_work_windows` | lower grade | no free reset | source-verified
N3 wrong implement/depth | bind a non-weed implement | `IMPLEMENT_INCOMPATIBLE`/`NO_CAPABLE_EQUIPMENT` | none | n/a | n/a | configure | verdict | n/a | no post | source-verified
N4 break mid-pass | implement breaks | order pauses, downtime, repair | missed window | crew capacity | repair debt | repair/parts | pause notice | machine quote lower | once | source-verified
N5 stone into harvest | carry stone load to harvest | harvester stone damage charge + condition loss | lot bruise dockage | stored lots, buyer | lot stamp | pick before harvest | harvest quality readout | downgrade/refusal | repair once | source-verified
N6 year boundary | carry seedbank, compaction, debt | none reset | next-season pressure | next season | persists | rotation/treatment | forecast alert | older machine lower | no reset | source-verified
N7 repair then resell | repair and sell/pledge | post-repair quote; lien guard | n/a | n/a | history | sale | n/a | no NAV compounding | net | source-verified
N8 weaker outlet | send downgraded crop to donation/another buyer | same grade gate | none | outlets | persisted grade | lawful disposal | refusal | no premium | no mint | source-verified
N9 repeat modes + fouling + spill | repeated same-mode passes then spill | resistance accrues; fouling refuses until paid cleanout; spill cleanup 3,600c + 15c/L | resistance persists | next field via uncleaned machine | stamps persist | clean implement, contain/clean | resistance + fouling + spill notices | n/a | cleanup once | source-verified
C1 calibration | attempt to calibrate weeder/stone picker depth | `calibrationKindsForMachine` returns `[]` for `weeder`/`stone_picker` kinds | no calibration debit ever applies | n/a | n/a | none reachable | no notice | n/a | n/a | source-verified (F-13-01)
P1 positive | timely, configured passes | lower seedbank/stone/injury and compaction | multi-season benefit | n/a | stamps | real pass cost | alerts clear as pressure falls | better grade | per-pass cost | source-verified
