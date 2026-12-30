# Gate 1 — Triggerable and reachable

**Verdict: Pass.**

All feedlot failure inputs in the prompt are reachable through a public tool or the Night
tick. No failure class requires a hidden argument or a non-existent handler.

| Trace element | Feedlot evidence (source-verified) |
|---|---|
| Public tool/action + schema | `buy_livestock` (`speciesId: 'feedlot'`, `head`, `facilityId`, `housing`); `manage_livestock` actions (`MANAGE_LIVESTOCK_ACTIONS`: feed, water, treat, remove_manure, remediate_pen, pen_cleaning, processor_queue, clean_incident, shelter, microclimate, report_disease, depopulate); `process_livestock`; `send_to_processing`; `cull_livestock`; `rehome_livestock`; `manage_predation`; `manage_water_ops`; `manage_herd_work`; `get_herd_status`; `call_vet`; `schedule_health_programme`; `run_herd_diagnostic` |
| Registration / availability predicate | `buy_livestock` phase `'*'` in `livestockToolEntries`; `manage_livestock` available when `state.livestock.length > 0`; `process_livestock` `available: (state) => state.livestock.length > 0`; `send_to_processing` requires a compatible herd |
| Handler | `buyLivestock` / `buyLivestockFromSales`; `manageLivestock` → `LIVESTOCK_ACTION_HANDLERS`; `manageLivestockDepth` (`processor_queue`, `auction`); `managePredation`; `waterOperationsToolEntries` |
| Engine mutation | `evaluateRation` / `rationSwitchPenalty`; `sizeWater` / `waterFreezeFraction`; `penConditionGainFactor`; `advanceHerdDisease` (Night); `assessTreatmentPrecision` / `recordTreatment`; `manureHandlingEconomics`; `seedHerdIncidentsFromEvents` |
| Scheduler / Night caller | `advanceHerdForTick`; `advancePredationNight`; `advanceHerdIncidentsNight`; `seedHerdIncidentsFromEvents`; `advanceDisposalCompounding` |
| Persisted state | `HerdState`: `feedReserveKg`, `waterReserveL`, `healthPct`, `conditionScore`, `manureKg`, `feedLot`, `waterQuality`, `disease`, `treatments`, `predation.beddingConditionPct`, `individuals` |
| Observation / alert | `buildObservation` (`penConditionBand`, `ammoniaPpm`), `reserveAlerts`, `careStatus`, `healthProgrammeCoverage`, `processorDeliverySlots` |
| Recovery action | `manage_livestock` feed / water (fill/test/treat/thaw/repair) / remove_manure / remediate_pen / pen_cleaning / treat; `call_vet`; `shelter`; `microclimate`; `clean_incident`; `manage_predation action=hygiene` |
| Buyer / disposal gate | `livestockSaleGate`, `liveHeadSaleGateBlock`, `processorDeliveryAcceptance`, `cullClassForHerd` |
| Ledger / NAV settlement | `postLedgerEntry`; `removeHeadAndValue`; `livestockSaleBookValueEntries`; `computeNav` / `forcedLiquidationNav` |
| Source symbols | `src/farmbench/catalog/data/animals/animals.json`; `src/farmbench/engine/scenario.ts#LIVESTOCK`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; `src/farmbench/engine/livestock-ration.ts#evaluateRation`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Evidence class | `source-verified` |

## Reachability notes (feedlot-specific)

- `feedlot` is not in the opening `LIVESTOCK` (`scenario.ts#LIVESTOCK` holds only `H-001`
  layer). The entry point is `buy_livestock` with `speciesId: 'feedlot'`; the generated herd
  id comes from `allocateHerdId` and is the correct audit id.
- `beef_feedlot` is NOT an accepted buy alias: `normalizeLivestockSpeciesId` maps `feeder`,
  `feeder_cattle` and `feedlot_cattle` to `feedlot` but not `beef_feedlot`, which returns
  `UNKNOWN_SPECIES`. The catalog and buy tool use `feedlot`.
- The cap is enforced before mutation in `buyLivestockFromSales`: a request above
  `HERD_CAPACITY_CAPS.feedlot` (60) returns `HOUSING_CAP_EXCEEDED`; a facility request above
  `design_head_capacity` returns `HOUSING_CAP_EXCEEDED`. A single buy can therefore never
  exceed 60 head, but a restock onto an existing herd still passes through the same
  `currentHead + head > cap` check.
- Overdensity remains reachable below the cap through the 85% `overstock` band in
  `advanceHerdForTick`, which feeds `dailyMortality` and the health stress load.
- Fire/spill reach feedlot through `HERD_INCIDENT_SPECIES` (includes `feedlot`) and a seeded
  `seedHerdIncidentsFromEvents` draw (a catalog `fire` event, or an open `barn_fire` /
  `chemical_spill` incident); there is no feedlot-only fire path.
- A water outage is reachable through `stockWaterOutage` (failed trough check or empty
  reserve with a `waterQuality` seam); `waterAction: 'repair'` restores the structure and
  `manage_water_ops` restores drinkable water.
- Manure-removal freeze/snow/winter-ban blocks are reachable because
  `manureHandlingEconomics` reads the tool day, `groundFrozen` and `snowCoverCm`, and the
  handler returns `PRECONDITION_FAILED` with `enablingTool: 'apply_manure'`.
- Herbivore health programme (`vaccinate`/`preg_check`/`lameness_score`/`fec`/`scc`) is
  reachable via `schedule_health_programme` plus `run_herd_diagnostic`, with cold-chain
  efficacy through `vaccineEfficacy`.

## Not reachable (recorded)

- `rehome_livestock` is reachable but does not call the sale gate (finding F-01).
- A feedlot late-sale haircut is not reachable because `lateSaleFeedWaste` is set only in
  the broiler branch of `livestockSaleGate` (finding F-02).
- Automatic pen-condition decay from manure accrual is not reachable unless the herd is
  opted into `manage_predation` (finding F-03).
- A coded double-booking refusal inside `withProcessorSlotBooking` is not reachable: the
  function only returns the additive next ledger map (finding F-07; the refusal occurs in
  `processorDeliveryAcceptance`).
