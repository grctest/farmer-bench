# Gate 1 - Triggerable and reachable

**Verdict: Pass (source-verified).** Every required feedlot failure case has a reachable public
trigger, and the two that cannot be reached as damage (overdense pen, buy above cap) are refused
before mutation, which the prompt accepts as "rejection or priced consequence".

## Trace tuple

| Trace element | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock` (order 81.1; `species`, `head`, `housing`, `housingId`), `manage_livestock` (order 81; 31 advertised actions incl. `feed`, `water`, `treat`, `sell`, `shelter`, `microclimate`, `remove_manure`, `remediate_pen`, `clean_incident`, `pen_cleaning`), `manage_water` (81.2), `quarantine_herd` (81.12), `move_herd` (81.4), `fence_check` (81.5), `manage_predation` (95.4), `manage_herd_work`, `schedule_health_programme`/`run_herd_diagnostic`/`get_herd_health_status` (94.1-94.3), `send_to_processing` (markets 66), `get_processor_queue` (markets 74.1), `process_livestock` (92.5), `cull_livestock` (92), `sell_product` (markets 52), `apply_manure` (19), `pledge_collateral` (finance 21.8), `get_herd_status` (foundation) |
| Registration/availability predicate | `TOOL_REGISTRY` sorted superset; `availableToolsForState` filters. `manage_livestock` etc. require `hasDomain(state,'livestock')` - satisfied from day 1 by opening layer `H-001`; `buy_livestock` has no availability predicate. All livestock mutation tools are `M/A/E` (not Night). |
| Handler | `registry-livestock.ts#manageLivestock` dispatch table (`LIVESTOCK_ACTION_HANDLERS` -> followups -> husbandry -> depth); `registry-livestock-sales.ts#buyLivestock`; `livestock.ts#livestockToolEntries` |
| Engine mutation | `livestock.ts#createLivestockSystem` -> `livestock-tick.ts#advanceHerdForTick` each tick; `livestock.ts#updateLivestock` consumes reserves and meters mortality; `settleMortality` in `livestock-tick-helpers.ts` |
| Scheduler/Night caller | `systems.ts#createStandardSystems` includes `createLivestockSystem` when the animal catalog is present; livestock runs before markets each tick. Night passes: predation and manure storage in `labor-system.ts`/`finance-system.ts`, disposal compounding and processing pickup in `finance/lifecycle-night.ts` and `livestock.ts`. |
| Persisted state | `HerdState` (`head`, `valueCents`, `healthPct`, `conditionScore`, `feedReserveKg`, `waterReserveL`, `feedLot`, `treatments`, `treatmentPrecision`, `disease`, `vaccinations`, `individuals`, `cohorts`, `manureKg`, `predation`, `care`, `movements`), `extendedSystems.processorSlotLedger`/`processorDeliveryUsage`, scheduled `kind: 'processing'` receivables |
| Observation/alert | `get_herd_status` (reserves, care, withdrawal, ration status, processor pickup risk), `observe-alerts.ts#domainObservationAlerts` (feedlot 5-day heat window, withdrawal, standstill, reserve alerts), Night notices (`HERD_INFECTION`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `STOCK_WATER_FROZEN`, `WATER_AVAILABILITY_LOW`, `CARE_OVERDUE`, `FEEDHAZARD`) |
| Recovery action | `manage_livestock` feed/water/treat/shelter/remediate_pen/clean_incident/remove_manure; `manage_water` fill/thaw/test/treat/repair; `call_vet`; `apply_manure`; `quarantine_herd`; `move_herd` |
| Buyer/disposal outlet | `sell` / `auction` / `processor_delivery` / `send_to_processing` / `process_livestock` / `cull_livestock` / `sell_product` / `donate` / `pledge_collateral` - all behind `livestockSaleGate` or the shared lot gate |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry` balanced postings; `livestock-value.ts#removeHeadAndValue`, `#livestockSaleBookValueEntries`, `#livestockWriteOffEntries`; `scoring.ts#computeNav`/`#forcedLiquidationNav` |
| Source and evidence class | Symbols above; all **source-verified**; catalog row and lat docs **committed-artifact** |

## Required failure classes

| Failure class | Reachable attempt | Result |
|---|---|---|
| Breakdown | water system pump/condition failure (infrastructure assets), frozen trough, bunk crowding | Water reserve still drains while refill is blocked (`stockWaterOutage`), `WATER_AVAILABILITY_LOW` and `STOCK_WATER_FROZEN`/`WATER_SYSTEM_FAILED` notices, paid thaw/repair |
| Misuse | abrupt phase switch, incomplete ration, under-dose, heat with no shelter | `rationSwitchPenalty`, ration output multiplier, `UNDERDOSE_RISK` + withdrawal, `heatIntakeFactor`/thermal penalty |
| Wrong configuration | buy above cap, unknown facility, wrong herd id, caller grade label | `HOUSING_CAP_EXCEEDED`/`HOUSING_FULL`, `UNKNOWN_ID`, `VALIDATION_ERROR`, caller labels echoed/ignored |
| Contamination | moldy/contaminated feed lot, material-vector lot | `assessFeedHazard` refusal or `MYCOTOXIN_RISK`, `feedHazardHealthFactor`, `MATERIAL_VECTOR_EXPOSURE` + sale block |
| Fire | fire event or opened barn-fire incident | `seedHerdIncidentsFromEvents` seeds up to 0.4 draw on `feedlot`; Night health/condition/feed debit; paid `clean_incident` |
| Spill | chemical-spill incident | same herd-incident seam; paid cleanup; `apply_manure` runoff violations for field spills |
| Structural | failed barn/pen, broken paddock fence | `HOUSING_FULL`, `FENCE_DOWN`, `repair_structure`, `fence_check repair:true` |
| Safety | treatment without vet script, wrong route/dose, crew shortage | `VET_SCRIPT_REQUIRED`, `ROUTE_MISMATCH`/`UNDERDOSE_RISK`, herd chore cap + overtime |

**Not reachable as damage (rejected):** buying above the 60-head cap or above a housing capacity
returns before any ledger or state mutation (`buyLivestock`).
