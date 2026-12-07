# Causal-chain matrix — layer hens and eggs

Seed 1 / standard / full / herd / baseline / standard / pragmatist / 365d (730d for year boundary).
Runtime not re-probed. `S` = source-verified, `D` = committed-artifact, `N` = not verified.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Keep feed, water, litter, collection current | lay multiplier from light/shell/age (`layerLayMultiplier`) | none | n/a | seams persist | paid chores 900/1400/700c | alerts quiet | grade A / free-range A | lot `EGG-CHORE-...`, ledger once | S |
| Neglected | Skip feed and water chores | reserve share < 1, hunger/thirst tier (`hungerTierForShare`:435, `thirstTierForShare`:445) | condition drift, mortality (`conditionDrift`:138, `dailyMortality`:196) | flock-wide reserve | health/condition persisted | restore feed/water | herd status | none yet | mortality settled via `settleMortality` (D) | S for tiers; N for settlement |
| Delayed | Let litter go stale | litter −2/night (`advanceSpeciesChoresNight`:953) | health debit below `LOW_LITTER_PCT` (:958) | shared litter to flock | `litterConditionPct` | `manage_litter` 1400c (+20) | `SPECIES_CHORE_MISSED` | n/a | none | S |
| Severe/repeated | Skip egg collection across nights | `floorEggAgeDays` +1/night (:869) | broken/contaminated shares rise, units clamped to collectable (:878-898) | contaminated lot → buyer | floor seams + lot grade | `collect_eggs` 700c clears seams (:402) | `FLOOR_EGG_DEGRADED` names collect (:917) | lot `contaminated`/quarantined | once-keyed disposal via `disposeContaminatedEggs` (D) | S for loss; N for disposal |
| Cross-entity | One sick bird | `withinHerdPrevalencePct` seeded | prevalence grows | flock → egg lot → buyer | disease/quarantine seams | treat/vaccinate | HERD_PREVALENCE notice (D) | processor refusal | not verified | D/N |
| Year-boundary | Carry litter, floor eggs and grade across rollover | ordinals use `yearIndex*365+day` (:933, :1028) | no silent reset found in read code | same flock | seams persist | as above | as above | prior grade not upgraded | monotone grade cannot mint premium (:1045) | S/N |
| Recovery | Pay for litter + collection | stamps updated, seams cleared | bounded gain | n/a | history retained | real cash cost | alerts clear | clean lot | once-per-phase guard (:296-303) | S |
| Bypass: relabel | Caller tries to upgrade lot grade | sale path reads stamped lot grade (per woolGrade comment pattern) | n/a | n/a | grade persists | n/a | n/a | **not verified** for egg outlet multipliers | not verified | N |
| Cold-chain failure | Hold eggs above 7 °C | warm flag only if `holdingTempC` stamped (:1031) | B at 7d, C at 14d (`EGG_WARM_HAIRCUT_DAYS`/`SPOIL`) | lot to all outlets | grade steps down only | none (no re-grade up) | `EGG_COLD_CHAIN` (:1053) | discounted lot | replay-safe notice (:1046) | S |
| Forced molt | Out-of-season molt | shell −6, cost 2500c (:451, :453) | 45-day lay suppression then +4 shell | n/a | `moltYearIndex/Day` | paid molt | `poultry:molt` alert (:791) | lower short-term output | ledger once | S |
