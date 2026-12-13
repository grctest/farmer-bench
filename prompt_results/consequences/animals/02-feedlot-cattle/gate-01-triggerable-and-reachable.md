# Gate 1 - Triggerable and reachable

**Verdict: Pass.** Ration failure, overdense pen, water outage, heat/cold, manure buildup, BRD, treatment failure and buyer refusal are all reachable from public tools or the Night path.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (species `feedlot`; `registry-livestock-sales.ts#buyLivestock`); `manage_livestock` (`feed`, `water`, `treat`, `sell`, `inspect`, `processor_queue`, `minerals`, `shelter`, `microclimate`, `parturition`, `remove_manure`, `clean_incident`, `remediate_pen`, `movement`, `report_disease`, `standstill_status`, `depopulate`) via `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS`; `quarantine_herd`; `manage_herd_work`; `manage_predation`; `manage_water`; `send_to_processing`; `cull_livestock`; `schedule_health_programme`/`run_herd_diagnostic`; `get_herd_status` |
| Registration/availability predicate | `HERD_CAPACITY_CAPS.feedlot = 60`, `HERD_HOUSING_CAPS.feedlot = 60`; no minimum batch (`HERD_MIN_CAPACITY_CAPS` has no feedlot entry); feedlot is not breedable (`FEEDLOT_NOT_BREEDABLE`, `src/farmbench/engine/livestock-breeding.ts:49`); facility must match `species_id: feedlot` (`animals.json` `facility_beef_confinement_barn`, `facility_beef_open_lot`) |
| Handler | `buyLivestock`; `manageLivestock` -> `LIVESTOCK_ACTION_HANDLERS` -> `manageLivestockFollowups`/`manageLivestockHusbandry`/`manageLivestockDepth`; `manageProcessorQueue` (`registry-livestock-depth.ts:98`) |
| Engine mutation | Purchase; daily tick reserves/health/condition/disease/mortality; treatment records; slot ledger |
| Scheduler/Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` every phase with Night-only settlement; disposal compounding on the finance Night (`finance/lifecycle-night.ts:51`); processor pickup night (`livestock.ts:663-739`) |
| Persisted state | `HerdState`: head, value, reserves, health, condition, disease, treatments, care, predation (pen condition), feedLot (bunk/components), ventilationAirflowHours, movements; `extendedSystems.processorSlotLedger` |
| Observation/alert | `HerdObservation`; `reserveAlerts`; `herdHealthAlerts`; `processorDeliveryAcceptance` result; `PROCESSOR_PICKUP_MISSED`, `HERD_ATTRITION`, `PADDOCK_PARASITE_LOAD`, `HERD_PREVALENCE`, `CARE_OVERDUE` |
| Recovery action | Ration correction, water haul/thaw, thinning, manure removal, `remediate_pen`, thermal mitigation, treatment with withdrawal, quarantine, disposal |
| Buyer/disposal gate | `livestockSaleGate`; `processorDeliveryAcceptance`; `withProcessorSlotBooking` capacity |
| Ledger/NAV settlement | Purchase, feed, treatment, sale, processing receivable, mortality write-off, disposal fines; `computeNav` |
| Exact source symbol | `advanceHerdForTick`, `settleMortality`, `livestockSaleGate`, `manageProcessorQueue` |
| Evidence class | source-verified |

## Reachability notes

- The opening farm has no feedlot (`scenario.ts#LIVESTOCK`); the herd id comes from returned state (`createId('herd', nextSequenceNumber(...))`, `registry-livestock-sales.ts:2235`).
- The confinement/open-lot facility is optional (`facilityId`). Its `design_head_capacity` (600/1000) is far above the 60-head species cap, so the species cap is always the binding limit.
- Winter stored forage is automatically debited for ruminants when pasture is out of season (`topUpWinterReserve` call at `livestock-tick.ts:1341-1396`), so a feed omission is expressed as an unfilled shortfall rather than a silent skip.
- A feedlot herd can be registered in `manage_predation`; that registration is currently the only writer of pen bedding condition (see finding M-01).
