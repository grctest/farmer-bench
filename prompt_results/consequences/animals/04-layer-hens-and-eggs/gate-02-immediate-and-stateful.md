# Gate 2 - Immediate and stateful

**Verdict: Pass.** Every trigger writes a persisted field that a later tick or outlet reads.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=feed/water/collect/treat`, `perform_species_chore`, `manage_poultry action=light/molt/register`, `buy_livestock` |
| Registration/availability predicate | Flock exists; chore requires registered species detail; molt requires a laying batch |
| Handler | `feedLivestock`, `collectLivestock`, `performSpeciesChore`, `startForcedMolt`, `registerPoultryCycle` |
| Engine mutation | `updateLivestock` writes `feedReserveKg`, `waterReserveL`, `productUnits`, `manureKg`, `healthPct`, `conditionScore`, `head`, `valueCents` (`livestock.ts:198-354`); `performSpeciesChore` writes `speciesDetail.litterConditionPct`, `eggsCollectedDozens`, `productUnits`, `productUnitsByProductId`, `healthPct`, inventory egg lot (`species-husbandry.ts:338-537`); `floorEggNightPatch` writes `floorEggAgeDays`, `floorEggContaminationPct`, `productUnits` (`poultry.ts:731-766` via `species-husbandry.ts:852-925`); `startForcedMolt` writes `moltYearIndex/moltDay` and `shellQualityPct -6` (`poultry.ts:587-639`) |
| Scheduler/Night caller | Night branches of the livestock tick and species chores; layer program Night (`poultry.ts#advanceLayerProgramNight`) |
| Persisted state | as above plus `care`, `disease`, `vaccinations`, `treatments`, `movements` |
| Observation/alert | `HERD_ATTRITION`, `PADDOCK_PARASITE_LOAD`, `HERD_INFECTION`, `SPECIES_CHORE_MISSED`, `FLOOR_EGG_DEGRADED`, `EGG_COLD_CHAIN`, `EGG_STALE`, `CARE_OVERDUE` |
| Recovery action | Feed/water, chores, collect, treat, molt, thin |
| Buyer/disposal gate | Sale gate; egg grade multipliers; contaminated-lot refusal |
| Ledger/NAV settlement | Chore wages, feed, treatment, egg sale, cull |
| Exact source symbol | `updateLivestock`, `performSpeciesChore`, `floorEggNightPatch` |
| Evidence class | source-verified |

## First persisted mutation by trigger

- **Feed/water neglect:** reserve draw and then `starved` health loss (`livestock.ts:280-311`); condition drift from shortfall (`livestock-reserves.ts:138-190`).
- **Stale/wet litter:** `manage_litter` raises `litterConditionPct` by 20; Night decays it by `LITTER_DECAY_PER_NIGHT` and debits health below `LOW_LITTER_PCT` (`species-husbandry.ts:951-960`).
- **Overcrowding:** density from head over the 1,500 cap feeds welfare space score and `overstock` (`livestock-welfare.ts:101-110`, `livestock-tick.ts:1097-1100`).
- **Uncollected eggs:** product units accrue every tick; `floorEggNightPatch` ages them, deducts broken/contaminated units and applies broodiness suppression (`species-husbandry.ts:852-925`, `poultry.ts:731-793`).
- **Shell/grade decay:** stored egg grade steps down at Night from age (and from warmth when `holdingTempC` is stamped) (`species-husbandry.ts:1018-1063`).
- **Disease:** new infection stamps `disease` with severity, quarantine and prevalence (`livestock-disease.ts:341-357`); HPAI can be drawn for poultry under the shipped mode.
- **Molt:** paid 2,500 cents, stamps the batch and lowers shell quality by 6 (`poultry.ts:620-638`).
