# Gate 3 — Progressive and bounded

**Verdict: pass with one bounded-attribution caveat (source-verified).** Every degradation
is clamped by a published constant; none resets instantly or grows unbounded.

## Bounds

| Quantity | Growth | Clamp / cap | Source |
|---|---|---|---|
| Paddock parasite load | `+0.05` per graze day | `[0,1]`; rest decays `×0.95`/day | `grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY`, `#PARASITE_DECAY_PER_REST_DAY`, `#grazePaddock`, `#restPaddockGrowth` |
| Forage ceiling | `×0.9` per overgrazed bout | floor 0 via deficit-fraction recovery; recovers `2%/extra rest day` | `grazing.ts#OVERGRAZE_CEILING_FACTOR`, `#recoverForageCeilingKgHa` |
| Herd parasite penalty | load-proportional | `intakeFactor ≥ 0.75`, `healthPenalty ≤ 0.3/day`, consequence mortality `load*0.0001` | `livestock-husbandry.ts#parasiteLoadForHerd`; `livestock-tick.ts#PARASITE_CONSEQUENCE_MORTALITY_SHARE` |
| Lameness score | stale footbath + wet + density + health/disease | `0..3` (`LAMENESS_SCORE_CAP`), cull-lame at `2`, health penalty `0.25` | `livestock-husbandry.ts#lamenessScoreForHerd` (:2136) |
| Copper severity | `doseMgPerHead / 50` | `[0,1]`; deaths `floor(head*sev*0.2)`; health penalty `6+22*sev` | `livestock-nutrition.ts#COPPER_TOXIC_MG_PER_HEAD`, `#COPPER_POISONING_MORTALITY_SHARE` |
| Copper dose history | one stamp per lot/year/day | last `16` (`MAX_COPPER_DOSE_STAMPS`) | `livestock-nutrition.ts#MAX_COPPER_DOSE_STAMPS` |
| Copper per-head attribution | ≤ 100 head stamped | above cap the flock keeps a group withdrawal and `attributionCapped` is reported | `livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP`, `#copperAttributionDisclosure` |
| Mortality debt | fractional accumulation | `[-0.999, 0.999]` | `livestock-tick-helpers.ts#settleMortality` (:463) |
| Within-herd mortality share | prevalence × severity | `≤ 0.0005` | `livestock-tick.ts#WITHIN_HERD_MORTALITY_CAP` |
| Predation risk | seasonal pressure × controls/guardians/carcass/hygiene | `≤ 0.2` per night | `predation.ts#predationRisk` (:433) |
| Predation events retained | one per event | `24` | `predation.ts#MAX_PREDATION_EVENTS` |
| Herd incident severity | fire/spill points | `0..100`, residual `×0.75`/tick, history `8` | `species-husbandry.ts#HERD_INCIDENT_MAX_SEVERITY`; `grazing.ts#consumeHerdIncidentTick` |
| Care health penalty | per stale day | feed `≤2`, water `≤3`, bedding `0.25`, vet `0.5` | `care.ts#careStatus` |
| Wool grade | health band `85/70`, fleece age `120/365` | A/B/C ladder, worst-of | `livestock-husbandry.ts#fleeceConditionGrade` |
| Carcass grade demerits | condition/health/weight/lame class | 0–3 demerits → A/B/C | `livestock-processing.ts#sheepCarcassGrade` |

## Caveat

`applyNightlyCopperDose` computes the dose from `herd.minerals.inventoryKg` (the whole
mineral reserve) rather than the copper-bearing lot quantity actually consumed
(`livestock-nutrition.ts`:936-947). Severity is still clamped to 1, but it can be inflated
by copper-free `sheep-mineral` held in the same reserve. See finding F-05.

Evidence class: source-verified; no seeded run was executed.
