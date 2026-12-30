# Gate 1 — Triggerable and reachable

Verdict: **Pass with caveats** (source-verified).

Every feed, water, litter, collection, disease and overcrowding path in scope has a public tool/action; four reachability caveats are recorded below.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `manage_livestock` actions `feed`, `water`, `collect`, `treat`, `sell`, `movement`, `report_disease`, `standstill_status`, `depopulate`, `clean_incident`, `pen_cleaning`, `microclimate`, `shelter`; `manage_poultry` actions `register`, `set_eggs`, `place`, `light`, `molt`, `status`; `perform_species_chore` (`check_brooder`, `manage_litter`, `collect_eggs`, `mortality_pickup`, …); `register_species_detail`; `dispose_contaminated_eggs`; `buy_livestock`; `create_housing`/`move_herd`; `schedule_health_programme`/`run_herd_diagnostic`; `sell_product`; `send_to_processing`; `cull_livestock`; `quarantine_herd`. Sources: `tools/registry/poultry.ts#poultryToolEntries`, `tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`, `tools/livestock/livestock.ts#livestockToolEntries`, `tools/registry/markets.ts` (`sell_product`), `tools/registry/housing.ts`, `tools/registry/herd-health.ts`. |
| Registration / availability predicate | `availableToolsForState` hides `LIVESTOCK_ONLY_TOOLS` until `hasDomain(state, 'livestock')` (opening `H-001` satisfies it); `manage_livestock` requires `state.livestock.length > 0`; mutation tools are phase `M/A/E`, `get_*` reads `*`; `perform_species_chore` requires `stockOperatorQualified` and a species-mapped detail kind. Source: `tools/registry.ts#availableToolsForState`. |
| Handler | `manageLivestock` → `LIVESTOCK_ACTION_HANDLERS` (`feed: feedLivestock`, `collect: collectLivestock`, `water: waterLivestock`, `sell: sellLivestock`, `clean_incident: cleanIncidentLivestock`); `manageLivestockFollowups` → `reportDiseaseFollowup`, `depopulateFollowup`, `standstillFollowup`; `managePoultry` → `registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`; `performSpeciesChore` → `performSpeciesChore`. |
| Engine mutation | `updateLivestock` consumes reserves and books output; `advanceHerdForTick` rolls `advanceHerdDisease` and per-head detail; `performSpeciesChore` mutates `speciesDetail`, `productUnits`, inventory; `advanceSpeciesChoresNight` decays litter, ages floor eggs and grades cold-stored lots; `advanceLayerProgramNight` moves phases and molt recovery. |
| Scheduler / Night caller | `createLaborSystem` → `runNightDomainPasses`: `advanceHatcheryNight`, `advanceLayerProgramNight`, `advanceSpeciesChoresNight`; the daily livestock system calls `advanceHerdForTick` on each tick and `advanceHerdDetail` at night in `individual` detail. Sources: `engine/labor-system.ts`, `engine/livestock.ts`, `engine/livestock-tick.ts`. |
| Persisted state | `HerdState.feedReserveKg`, `waterReserveL`, `healthPct`, `productUnits`, `disease`, `vaccinations`, `speciesDetail`, `poultryCycle`, `floorEgg*`, `care`, inventory lots, ledger. |
| Observation / alert | `speciesChoreAlerts`, `poultryAlerts`, `poultryNextActions`, `careStatus`, `domainObservationAlerts`, `buildObservation`. |
| Recovery action | `manage_livestock action=feed`/`water`/`treat`, `perform_species_chore`, `manage_poultry action=light`/`molt`, `manage_livestock action=report_disease`/`depopulate`. |
| Buyer / disposal gate | `livestockSaleGate`, `livestockProductGateBlock`, `lotFoodSafetyBlock`, `lotSettlementGuard`, `sharedOutletLotBlock`; `dispose_contaminated_eggs`, `disposeRefusedLot`. |
| Ledger / NAV settlement | `postLedgerEntry` on chore/collect/sale; `computeNav` / `forcedLiquidationNav` / `scoreFarmRun`. |

## Reachability caveats

1. **`collect_eggs` needs `poultryCycle`.** The chore calls `layerProductionFactor(herd)` and refuses when `layingHead <= 0` (`no active laying batch`). The opening `H-001` has no `poultryCycle`, so the chore fails until `manage_poultry action=register`. `manage_livestock action=collect` works without registration.
2. **Litter / brooder state needs `speciesDetail`.** Opening `H-001` has no `speciesDetail`, so `advanceSpeciesChoresNight` skips litter decay until `register_species_detail` or any chore creates the seam. Floor-egg aging runs regardless.
3. **Overcrowding is reachable only up to the 1 500 species cap.** `buy_livestock` enforces `HERD_CAPACITY_CAPS.layer = 1500` and `checkHousingCapacity`; `create_housing` capacity is bounded by barn square footage, so a caller cannot raise the cap with a tool argument.
4. **HPAI natural draw is always on.** `advanceHerdForTick` passes `poultryHpaiDrawEnabled: true` unconditionally; `resolveRunConfig` forces `realism_v1`, making `POULTRY_HPAI_ANNUAL_RISK` (0.001/yr, stream `poultry_hpai`) live without a ruleset switch.

Evidence class: source-verified.
