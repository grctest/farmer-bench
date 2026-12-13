# Gate 1 - Triggerable and reachable

Every density, litter, water, phase, heat and disease case must be reachable from a
public tool or the Night path, not from a helper alone.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `buy_livestock` (speciesId, head, housing, housingId, facilityId); `manage_livestock` actions `feed`, `water`, `treat`, `sell`, `microclimate`, `movement`, `report_disease`, `depopulate`, `standstill_status`; `register_species_detail`; `perform_species_chore` (check_brooder, manage_litter, mortality_pickup); `manage_poultry` (register, set_eggs, place, status); `process_livestock`; `send_to_processing`; `sell_product` (`meat-chicken`) |
| Registration/availability predicate | Animal catalog `broiler`; tools available when `state.livestock.length > 0`; species detail gated by `detailKindFor` -> `poultry`; `manage_poultry` requires a herd with `poultryCycle` for most actions |
| Handler | `buyLivestock`, `manageLivestock` feed/water/treat/sell handlers, `performSpeciesChore`, `registerSpeciesDetail`, `poultryToolEntries`, `process_livestock`, `send_to_processing` |
| Engine mutation | `advanceHerdForTick`, `herdDiscipline`, `advanceHerdDisease`, `settleMortality`, `advanceSpeciesChoresNight`, `advanceHatcheryNight`, `advanceLayerProgramNight`, `placeChicks`, `removeHeadAndValue` |
| Scheduler/Night caller | `createLivestockSystem` (system before labor); `runNightDomainPasses` -> `advanceHatcheryNight`, `advanceLayerProgramNight`, `advancePredationNight`, `advanceSpeciesChoresNight`, `advanceHerdIncidentsNight`; `finance-system.ts:188` -> `advanceDisposalCompounding` |
| Persisted state | `HerdState` (head, healthPct, avgWeightKg, daysSinceBirth, feed/water reserves, disease, treatments, poultryCycle, speciesDetail, brooderTempC, predation), inventory lots, ledger |
| Observation/alert | `poultryAlerts`, `speciesChoreAlerts`, `poultryNextActions`, `domainObservationAlerts` (broiler heat window), `HERD_INFECTION`, `HERD_PREVALENCE`, `CARE_OVERDUE`, `HERD_ATTRITION`, `DISPOSAL_COMPOUND`, sale-gate codes |
| Recovery action | feed/water, treat (withdrawal), manage_litter, check_brooder, microclimate, predation hygiene, pen remediation, disposal, depopulate |
| Buyer/disposal gate | `livestockSaleGate`, `processorDeliveryAcceptance`, `withProcessorSlotBooking`, `applyLateSaleDiscountCents`, `manage_predation action=dispose` |
| Ledger/NAV settlement | `postLedgerEntry`, `removeHeadAndValue`, `livestockSaleBookValueEntries`, `computeNav` (herd `valueCents`) |
| Exact source symbol | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| Evidence class | source-verified; committed-artifact for catalog ids |

## Assessment

**Pass with gaps.** Density (`HERD_HOUSING_CAPS.broiler` 2500, `checkHousingCapacity`),
heat (`heatFactorForHerd`), phase ration (`broilerPhaseForAge`), disease
(`advanceHerdDisease`), water shortfall and processing are all reachable. Three
reachability gaps are carried to findings: the litter chore cannot reach the ammonia
authority (M4); brooder expiry cannot reach the persisted top-level `brooderTempC`
(M3); a `finish` broiler batch has no enabling action (L7). Runtime reachability is
not re-probed.
