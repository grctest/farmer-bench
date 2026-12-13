# Gate 3 - Progressive and bounded

Litter decay, heat loss, FCR loss, mortality and disposal charge accrue under
clamps with integer head and cash.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night tick; `manage_livestock`; `perform_species_chore`; `manage_predation` |
| Registration/availability predicate | Stocked broiler herd; optional predation/species-detail seams |
| Handler | `advanceHerdForTick`, `advanceSpeciesChoresNight`, `advanceDisposalCompounding` |
| Engine mutation | Litter `-2`/night (floor 0) and `-2` health below 40%; brooder health `-1` out of 24-35 C; ammonia `AMMONIA_HEALTH_PENALTY` 0.5 and `AMMONIA_MORTALITY_RATE` 0.0002 above 25 ppm; heat factor floor 0.35; `conditionDrift`/`dailyMortality` clamps; `settleMortality` debt clamp `[-0.999, 0.999]`; survival/health clamps 0..100 |
| Scheduler/Night caller | `runNightDomainPasses`; finance Night close |
| Persisted state | `healthPct`, `conditionScore`, `tickMortalityDebt`, `head`, `movements`, `speciesDetail.litterConditionPct`, `predation.beddingConditionPct`, `disposalCompoundedMovementIds` |
| Observation/alert | `SPECIES_CHORE_MISSED`, `CARE_OVERDUE`, `DISPOSAL_COMPOUND`, `HERD_ATTRITION` |
| Recovery action | manage_litter, mortality_pickup/dispose, ventilation, microclimate |
| Buyer/disposal gate | Dead-stock disposal before sale of dead stock; disposal gate blocks dead animals |
| Ledger/NAV settlement | Mortality disposal fines post `fines`/`cash`/`accounts_payable`; herd value written down proportionally |
| Exact source symbol | `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `#advanceDisposalCompounding`; `src/farmbench/engine/livestock-reserves.ts#dailyMortality` |
| Evidence class | source-verified |

## Assessment

**Pass.** Every loss leg is clamped and monotone; disposal compounding is capped at
`DISPOSAL_COMPOUND_CAP_CENTS` and guarded by a single-writer movement key. Note the
litter and ammonia tracks are independent (M4), so the progressive litter decay the
chore addresses is not the one ammonia prices.
