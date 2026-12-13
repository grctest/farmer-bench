# Gate 1 - Triggerable and reachable

**Verdict: Pass.** Feed/water neglect, litter decay, overcrowding, disease, uncollected eggs, grade decay, storage aging, depopulation and buyer refusal are each reachable from a public tool or the Night path.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (`registry-livestock-sales.ts#buyLivestock`); `manage_livestock` (`feed`, `water`, `collect`, `sell`, `treat`, `vaccinate`, `inspect`, `report_disease`, `standstill_status`, `depopulate`, `clean_incident`, `remediate_pen`); `manage_poultry` (`register`, `set_eggs`, `place`, `light`, `molt`, `status`; `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`); `perform_species_chore`, `register_species_detail`, `get_species_status` (`src/farmbench/tools/registry/species-husbandry.ts`); `create_housing`, `fence_check`; `schedule_health_programme`, `run_herd_diagnostic`; `sell_product`; `donate`; `cull_livestock` |
| Registration/availability predicate | Opening flock `H-001` (60 layers) exists; `HERD_HOUSING_CAPS.layer = 1500`; the poultry lifecycle seam is opt-in via `manage_poultry action=register`; species chores require `register_species_detail` with a poultry flock (`detailKindFor`, `species-husbandry.ts:264-272`); coop capacity at `place` (`housing.ts#checkHousingCapacity`) |
| Handler | `manageLivestock` -> `collectLivestock`; `performSpeciesChore`; `registerPoultryCycle`; `advanceLayerProgramNight`; `reportDiseaseFollowup`; `depopulateFollowup` |
| Engine mutation | Reserves, `healthPct`, `conditionScore`, `productUnits`, `poultryCycle.batches`, `speciesDetail`, `disease`, `care`, `movements`, `head`, `valueCents` |
| Scheduler/Night caller | `advanceHerdForTick` every phase; `advanceSpeciesChoresNight` and `advanceLayerProgramNight` on Night; `advancePredationNight` for ranging fox raids |
| Persisted state | `productUnits`, `productUnitsByProductId`, `poultryCycle`, `speciesDetail`, `floorEggAgeDays`, `floorEggContaminationPct`, `care`, `disease`, `vaccinations`, `treatments`, `movements` |
| Observation/alert | `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`, `domainObservationAlerts`, `HerdObservation` |
| Recovery action | Feed/water, brooder/litter chores, collect, thin, treat/vaccinate, standstill, depopulation with indemnity |
| Buyer/disposal gate | `livestockSaleGate`; `lotConsumptionBlock`; egg shell/housing multipliers; `spent-hens` outlet |
| Ledger/NAV settlement | Chore wages, feed, treatment, egg sale revenue, spent-hen cull, indemnity, fines; `computeNav` |
| Exact source symbol | `advanceHerdForTick`, `advanceSpeciesChoresNight`, `layerProductionFactor`, `livestockSaleGate` |
| Evidence class | source-verified |

## Reachability notes

- `H-001` is seeded at day 126 with zero feed/water reserve (`scenario.ts#LIVESTOCK`), so the primary probe needs an immediate feed and water task; an unfed Night already triggers `starved` health loss in `updateLivestock`.
- `facility_layer_cagefree_barn` (`animals.json`) is the CFO anchor; it is optional for the herd but required for a facility-bound pen.
- Above `FULL_INDIVIDUAL_TABLE_CAP = 2,500` birds, per-head claims are bounded by sentinel sampling (`SENTINEL_SAMPLE_CAP = 250`), so a large flock's individual-level claims are explicitly bounded.
- Ranging layers are exposed to fox raids (`applyFoxRaid` only applies to layer/broiler on range without predator proofing, `livestock-tick-helpers.ts:32-78`).
