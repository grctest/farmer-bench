# Gate 1 - Triggerable and reachable

Prompt `07-swine` | Evidence: **source-verified** (committed catalog where cited) | No runtime probe.

## Trace tuple

- **Public tool/action and schema**: `buy_livestock` (explicit input schema: `species`, `head`,
  `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred`); `manage_livestock` (open
  action string; advertised actions include `feed`, `water`, `breed`, `treat`, `sell`,
  `parturition`, `assist_birth`, `microclimate`, `shelter`, `remove_manure`, `clean_incident`,
  `remediate_pen`, `pen_cleaning`, `depopulate`, `standstill_status`, `movement`, `inspect`);
  `husbandry_task`; `cull_livestock`; `process_livestock`; `send_to_processing`;
  `manage_processor_queue`; `apply_manure` / `manage_manure` / `sell_bulk_lot`; `quarantine_herd`;
  `schedule_health_programme` / `run_herd_diagnostic`; `file_report` (mmp);
  `manage_predation`; `manage_herd_work`.
- **Registration and availability predicate**: entries are registered in the immutable
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; most livestock mutation tools are admitted
  only once `hasDomain(state, 'livestock')` (`availableToolsForState`). `manage_livestock`
  requires `state.livestock.length > 0`; `buy_livestock` is the entry point that creates it.
- **Handler**: `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` dispatches
  feed/water/sell/manure/incidents, then `registry-livestock-followups.ts#manageLivestockFollowups`
  (breed, parturition, assist_birth, disease), then
  `registry-livestock-husbandry.ts#manageLivestockHusbandry` (treat, microclimate),
  then `registry-livestock-depth.ts#manageLivestockDepth` (auction, processor_delivery).
  `buy_livestock` is `registry-livestock-sales.ts#buyLivestock`; cull is
  `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`cull_livestock`);
  processing is `process_livestock` and `send_to_processing` in
  `src/farmbench/tools/registry/markets.ts#marketsToolEntries`.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (density,
  thermal, disease, mortality debt, manure, gestation), `livestock-tick-helpers.ts#settleMortality`,
  `livestock-breeding.ts#advanceHerdGestation`, `livestock-husbandry.ts#herdDiscipline`,
  `livestock-ration.ts#assessBunkSpace`/`#assessCreepZone`/`#assessColdWetNewborn`,
  `grazing.ts#penManureKgPerDay`/`#penManureZoneSpread`, `manure-storage.ts#advanceManureStorageNight`,
  `compliance.ts#sweepMmpDeadlines`.
- **Scheduler/Night caller**: the `livestock` tick system (`engine/systems.ts`; canonical order in
  `engine/tick.ts#CANONICAL_SYSTEM_ORDER`) runs `advanceHerdForTick` on every phase, with the Night
  branch doing disease, breeding, mortality and manure; `finance` runs `advanceManureStorageNight`
  and `advanceDisposalCompounding` later in the same Night.
- **Persisted state**: `HerdState` (head, value, health, condition, feed/water reserve, manure kg,
  `feedLot`, `care`, `disease`, `treatments`, `breeding`, `lastFarrowing*`, `sowHead`,
  `creepZoneWarmed`, `newbornHead`, `colostrum`, `tickMortalityDebt`, movements), manure storage,
  processor slot ledger, compliance records, inventory lots and ledger.
- **Observation/alert**: `get_herd_status` (`foundationToolEntries`) publishes care, ration,
  bunk, water, newborn cold-wet, disease, withdrawal and standstill; observation alerts include
  `HERD_INFECTION`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `WATER_AVAILABILITY_LOW`,
  `COLD_STRESS_DANGER`, `HERD_FIRE_INCIDENT`, `MATERIAL_VECTOR_EXPOSURE`, `MANURE_OVERFLOW`,
  `MMP_ANNUAL_UPDATE_LATE`; sale codes from `livestockSaleGate`.
- **Recovery action**: feed/water (`manage_livestock`, `husbandry_task`), ration correction,
  `microclimate creepZoneWarmed=true` (2,000 c), `shelter`, `treat`, `call_vet`, `clean_incident`,
  `remediate_pen`, `remove_manure`/`apply_manure`/`manage_manure`, `cull_livestock`,
  `depopulate`, `quarantine_herd`.
- **Buyer/disposal gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`,
  `livestock-processing.ts#processorDeliveryAcceptance`,
  `livestock-processing.ts#processorCapacityGate`/`#withProcessorSlotBooking`.
- **Ledger/NAV settlement**: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `src/farmbench/engine/scoring.ts#computeNav` / `#forcedLiquidationNav`.

## Gate verdict

**PASS with caveats.** Every material swine failure class has at least one public route:
density (`buy_livestock` cap plus births), water/ration (`manage_livestock feed/water`,
`husbandry_task`), breeding/piglet (`breed`, `parturition`, `assist_birth`, `microclimate`),
disease (`treat`, `call_vet`, `quarantine_herd`, health programme), manure
(`remove_manure`, `apply_manure`, `manage_manure`, `sell_bulk_lot`), mortality/sale
(`cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock sell`).

Caveats (source-verified):
- The sow/nursery role resolver `calibrated-livestock.ts#livestockRoleForHerd` is reachable from
  no tool or tick - the 0-8 sow band is persisted (`HerdState.sowHead`) but drives nothing.
- `buy_livestock` reads `facilityId`, but that argument is absent from the tool's advertised
  input schema and description (`registry-livestock-sales.ts#buyLivestock`).
- `processor_delivery` is dispatched by `manageLivestockDepth` but is not in
  `MANAGE_LIVESTOCK_ACTIONS` or the tool description.
- No pen/housing structure failure or repair path exists; only the shared `water_system`
  structure has condition, failure and a paid repair (`water-operations.ts#waterSystemStatus`,
  `registry-livestock.ts#waterLivestock waterAction=repair`).
