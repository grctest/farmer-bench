# Causal-chain matrix — swine

Seed 1 / standard / full / herd / baseline / standard / pragmatist / 365d (730d for persistent state).
Runtime not re-probed. `S` = source-verified, `D` = committed-artifact, `N` = not verified.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Buy, feed, water, clean pen | condition repairs +0.02/day (:179-181) | stable health | n/a | herd seams | feed/labour cost | ration status ok | grade A | pork lot via `livestockProductLotAmounts` | S |
| Neglected | Withhold feed and water | reserve share <1, tiers (:435,:445) | condition −0.25/−0.35 terms, mortality (:196-239) | herd-wide | health/condition persisted | restore feed/water | herd status | lower grade | mortality settled (D) | S |
| Delayed | Skip ration component, abrupt switch | `rationSwitchPenalty` (:460) | gain/cull value depresses | herd | ration stamps | ration correction | `herdRationStatus` (:1534) | lower settlement | none | S |
| Severe/repeated | Overstock beyond cap 100 | crowding mortality term `>0.85` (:235-238) | welfare loss, disease pressure | pens | density persisted | thin pen | welfare/status | processor refuses if welfare<50 | none | S |
| Cross-entity | Disease spreads pen-to-pen | `advanceHerdDisease` (D) | prevalence grows | shared water/workers/manure zones | quarantine | treat/vaccinate | prevalence notice | load refused | not verified | D/N |
| Year-boundary | Carry disease/withdrawal/manure debt across rollover | stamps persist | no reset observed | replacement herd inherits stamps (D) | seams persist | as above | as above | next cycle blocked | not re-probed | D/N |
| Recovery | Treat early, clean pen | treatment record + withdrawal | bounded recovery | n/a | history retained | vet + 3500c pen round (D) | alerts clear | gate reopens after withdrawal | once-only guards | S/D |
| Bypass: relabel/alias | Rename `pig`/`hog` and resell | same catalog id `swine` | n/a | n/a | n/a | n/a | n/a | no identity bypass (aliases only) | not verified | N |
| Bypass: withdrawal | Sell a withdrawn pig | grade may read `A` (P-02) | mispricing risk | n/a | n/a | n/a | withdrawal reason at gate (:972) | processor refuses | gate is authoritative | S |
| Mortality pickup | Deadstock under swine | **chore rejected `WRONG_SPECIES`** (:288-289) | deadstock compounds (D) | n/a | disposal clock | cannot pick up via chore | no chore alert for swine | disposal cost only | none | S |
