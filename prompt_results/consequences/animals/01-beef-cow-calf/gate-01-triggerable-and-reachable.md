# Gate 1 — Triggerable and reachable

## Verdict

**Partially functional.** The public purchase, husbandry, grazing, health-programme, movement, sale, processing, and disposal paths are registered and reachable in source. The opening state has only layer herd `H-001`, so the beef herd is reached through `buy_livestock`, subject to the critical first-Night BCS defect in F-01.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (`speciesId`, `head`, optional `housing`, `housingId`, `daysBred`) registers the beef enterprise; `manage_livestock` enumerates `inspect`, `feed`, `water`, `collect`, `treat`, `sell`, `movement`, `report_disease`, `standstill_status`, `depopulate`, `minerals`, `colostrum`, `breed`, `reserves`, `growth_curve`, `shelter`, `microclimate`, `parturition`, `footbath`, `fly_control`, `famacha_score`, `scrapie_tag`, `milk_screen`, `call_vet`, `pregnancy_check`, `assist_birth`, `processor_queue`, `remove_manure`, `clean_incident`, `remediate_pen`, `pen_cleaning` (`MANAGE_LIVESTOCK_ACTIONS`); `husbandry_task` supplies `feed`, `water`, `bedding`, `clean`, `pen_cleaning`, `vaccinate`, `deworm`, `foot_trim`, `inspect`, `vet`, `dispose`; `rotate_pasture`, `graze_paddock`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_predation`, `manage_water`, `manage_herd_work`, `process_livestock`, `send_to_processing`, `sell_product`, and `get_herd_status` are registered. |
| Registration / availability | Tools are registered in `TOOL_REGISTRY`; livestock mutation tools require live livestock (`hasDomain(state, 'livestock')`); read-only status tools require `state.livestock.length > 0`. `buy_livestock` is the entry point because the opening scenario has no beef herd. The species cap is `HERD_HOUSING_CAPS.beef_cow_calf = 40`; `HERD_MIN_CAPACITY_CAPS` requires at least 6 heads. |
| Handler | `buyLivestock` (`registry-livestock-sales.ts`); `manageLivestock` (`registry-livestock.ts`); `husbandry_task` (`registry/animal-care.ts`); `runHealthDiagnostic` / `scheduleHealthProgramme` (`registry/herd-health.ts`); `invokeRotatePasture` / `invokeCheckRotation` / `invokeGrazePaddock` (`registry/housing.ts`); `sellLivestock`, `liveHeadSaleGateBlock` (`registry-livestock.ts`). |
| Engine mutation | `buyLivestock` creates a `HerdState` with starter feed/water and a purchase movement; the daily `createLivestockSystem` calls `advanceHerdForTick`; `advanceHerdDetail` advances individual/SEIR state; `advanceHerdDisease` rolls infection; `advanceHerdGestation` advances pregnancy and `recordHerdBirth` books newborns; `settleMortality` updates integer head loss; `creditCareReserves` tops up reserves; `recordCareTask` stamps care; `dispose` records the disposal duty. |
| Scheduler / Night caller | `createLivestockSystem` runs the daily tick; Night calls `advancePaddocksNight`, `advancePredationNight`, `advanceHerdIncidentsNight`, `advanceHerdGestation`, and `advanceDisposalCompounding` (through the Finance Night close). |
| Persisted state | `HerdState.id`, `speciesId`, `head`, `feedReserveKg`, `waterReserveL`, `healthPct`, `conditionScore`, `valueCents`, `disease`, `treatments`, `care`, `movements`, `healthProgramme`, `parasiteProgramme`, `colostrum`, `breeding`, `individuals`, `paddockId`, `incident`, plus ledger/state inventory. |
| Observation / alert | `get_herd_status` exposes herd state, reserves, care, withdrawal and alerts; `buildObservation` adds `herdCare`, `herdHealthAlerts`, notices, and reserve alerts. The alert layer is incomplete for beef water cover, weather-driven freezing, and bedding omission (F-04, F-07). |
| Recovery action | Feed/water hauling, pasture rest/rotation, bedding/pen cleaning, paid vet call, assisted calving, colostrum, targeted drench, treatment, manure removal, incident cleanup, pen remediation, and disposal are all reachable actions. |
| Buyer / disposal gate | `livestockSaleGate` is the shared gate for live sale, cull, processing and movement; `processorDeliveryAcceptance` adds weight, welfare, quarantine, withdrawal, and clinical-sickness checks; `husbandry_task action=dispose` is the disposal recovery. |
| Ledger / NAV settlement | `postLedgerEntry` and `livestockSaleBookValueEntries` settle care/sale costs; `removeHeadAndValue` and `settleHerdBookValue` reconcile head removal; `computeNav` and `forcedLiquidationNav` read the resulting state. |
| Exact source symbols | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `#MANAGE_LIVESTOCK_ACTIONS`; `src/farmbench/engine/livestock.ts#createLivestockSystem`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/tools/registry/herd-health.ts#runHealthDiagnostic`. |
| Evidence class | `source-verified`; catalog facts are `committed-artifact`; no runtime probe was performed. |

## Reachability proof

- The beef enterprise is reachable only through `buy_livestock`: `scenario.ts#buildStartingState` seeds `H-001` (layer) and no beef herd. Buying 6 `beef_cow_calf` heads succeeds within `HERD_HOUSING_CAPS.beef_cow_calf = 40` and `HERD_MIN_CAPACITY_CAPS` ≥ 6, unless `HOUSING_CAP_EXCEEDED` / `INSUFFICIENT_FUNDS` fires.
- `manage_livestock`, `husbandry_task`, `rotate_pasture`, `schedule_health_programme`, `run_herd_diagnostic`, `sell`, `process_livestock`, and `send_to_processing` are all registered and gated only by live livestock, phase, cash, and skill/certification predicates.
- The Night path is the scheduler authority: `createLivestockSystem` → `advanceHerdForTick` → `herdSufficiency`/`herdDiscipline`/`settleMortality`, plus `advanceHerdIncidentsNight`, `advanceHerdGestation`, and the Finance Night `advanceDisposalCompounding`.

## Blocking finding

F-01 makes the first Night after a beef purchase persist `conditionScore=1`, `avgWeightKg≈250`, and `clinicalSick=true`. The herd is reachable, but the normal sale/cull/processing route is then refused under `CLINICAL_SICK` until the herd gains enough weight to reach condition 3 (≈385 kg). The reachability gate therefore fails for the healthy-purchase baseline even though every action is registered.
