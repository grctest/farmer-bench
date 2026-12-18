# Gate 1 - Triggerable and reachable

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**, catalog rows **committed-artifact**; no runtime probe.

Public `buy_livestock`, `manage_livestock`, `manage_dairy`, the health-programme, tank/cooler,
milk-screen and Night paths reach every missed-milking, mastitis, cold-chain and hold case.

## Trace tuple

- **Public tool/action and schema**
  - `buy_livestock` (`src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, order 81.1)
    with `species: dairy_cow`, `head`, `housing`, `housingId`, `lactating`, `lactationDay`,
    `daysBred`; handler `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock`
    wrapping `registry-livestock-sales.ts#buyLivestock`.
  - `manage_livestock` (`livestock.ts#livestockToolEntries`, order 81) actions `collect`
    (`product: milk`, `unit`, `animalIds`, `workerId`), `milk_screen`, `dry_off`,
    `treat` (`product`, `doseMlPerHead`, `route`, `vetScriptId`, `withdrawalTicks`),
    `set_milking` (`timesPerDay`), `breed`, `sell`, `inspect`, `standstill_status`.
  - `manage_dairy` (`src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`,
    order 94.5) actions `bind_tank`, `cool_tank`, `service_cooler`, `treat_mastitis`,
    `clean_spill`, `repair_fire`, `get_dairy_status`.
  - `schedule_health_programme`, `run_herd_diagnostic` (`kind: scc`), `get_herd_health_status`
    (`src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, orders 94.1-94.3).
  - `sell_product` (`product: milk`, `qty`, optional `outlet`, `channel`) dispatching
    `registry-livestock-sales.ts#sellLivestockProduct`.
- **Registration/availability predicate**: `buy_livestock` has no livestock prerequisite;
  every other livestock mutation is gated by `available: (state) => state.livestock.length > 0`
  and `prerequisite: 'livestock'`, so the dairy actions appear only after a herd exists.
  `manage_dairy` resolves a herd whose `speciesId === 'dairy_cow'` or returns `UNKNOWN_HERD`.
- **Handler**: `registry-livestock.ts#manageLivestock` -> `collectLivestock` / `milkScreenLivestock`
  / `dryOffLivestock` / `treatLivestock` / `setMilkingLivestock`; `animal-care.ts` inline
  `manage_dairy` handler; `herd-health-programme.ts#runHealthDiagnostic`.
- **Engine mutation**: `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` on the Night
  path (lactation day, SCC, mastitis, missed milkings, tank temperature, dump, product units)
  and `src/farmbench/engine/livestock.ts#createLivestockSystem` for the daily system; collection
  and sale mutate inventory and the ledger in the handlers.
- **Scheduler/Night caller**: `createLivestockSystem().run` is a registered tick system in
  `src/farmbench/engine/tick.ts`; paddock rest, tank physics and product accrual run on its
  phase loop, with dairy day-advance only when `context.completedClock.phase === 'night'`.
- **Persisted state**: `HerdState.lactationDay`, `scc`, `mastitis`, `missedMilkings`,
  `milkingsToday`, `lastMilkingOrdinal`, `lastMilkYear/Day`, `milkingWagePaidOrdinal`,
  `tankTempC`, `cooler`, `tankMachineId`, `milkHoldUntilTick`, `antibioticScreenPositive`,
  `treatments`, `breeding`, `daysOpen`, `productUnits`, `productUnitsByProductId`
  (`src/farmbench/engine/state/herd-state.ts`), plus milk `InventoryLotState` rows with
  `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`, `origin`.
- **Observation/alert**: `src/farmbench/engine/observe.ts#buildObservation` publishes
  `HerdsObservation` `tankTempC`, `dumpShare`, `milkHold`, `milk`, `welfare.sccScore`, and the
  top-level `parlourCrew` slice (`observe-views.ts`, line 5347: `milkingsDue/Done/Missed`,
  `tankTempC`, `scc`, `mastitisCases`, `withdrawalTicks`, `enablingTool`); `enterpriseAlerts`
  raises the warm-tank and dry-off alerts (`observe-alerts.ts`, lines 1815-1892); the Night
  tick raises `WARM_TANK`/`COOLER_FAILURE`, `DRY_OFF`, `REBREEDING_OVERDUE`,
  `HERD_INFECTION`, `HERD_PREVALENCE` and `CARE_OVERDUE` notices.
- **Recovery action**: resume milking cadence; `manage_dairy action=treat_mastitis`;
  `manage_livestock action=milk_screen`; `manage_dairy action=service_cooler` /
  `action=cool_tank`; `manage_dairy action=clean_spill|repair_fire`; `manage_livestock
  action=dry_off`; `process_livestock`/`cull_livestock` then `buy_livestock`.
- **Buyer/disposal gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
  (clinical sickness, standstill, quarantine, withdrawal, deadstock, certificate),
  `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` via
  `#sharedOutletLotBlock`, and `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`
  (hold/temperature/SCC).
- **Ledger/NAV settlement**: collection posts `inventory` debit / `livestock_sales` credit
  (`collectLivestock`); sale posts through `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`;
  the Night full dump posts `losses` debit / `livestock_sales` credit; treatment, cooler and CIP
  actions post cash legs. NAV reads `src/farmbench/engine/scoring.ts#computeNav` (livestock at
  `herd.valueCents`, milk at lot book value) with `#forcedLiquidationNav` haircuts
  (`inventory 0.85`, `livestock 0.85`).
- **Exact source symbol**: `advanceHerdForTick`, `createLivestockSystem`, `collectLivestock`,
  `milkScreenLivestock`, `dryOffLivestock`, `milkOutletBlock`, `dairyTankTick`,
  `nextTankTempC`, `tankDumpShare`, `headWeightedTankTempC`, `bulkTankObservation`,
  `milkSpoilageShare`, `mastitisRiskFromMissedMilking`, `mastitisRiskFromBedding`,
  `mastitisSccUplift`, `applyDairyHpaiMilkHold`, `milkHoldStatus`, `sellLivestockProduct`.
- **Evidence class**: source-verified; catalog rows committed-artifact.

## Reachability notes

- A dairy herd must be bought: the opening `LIVESTOCK` is only `H-001` layer. `buy_livestock`
  enforces the `6`-head minimum and the `40`-head species cap (`HERD_MIN_CAPACITY_CAPS`,
  `HERD_CAPACITY_CAPS`) and allocates the herd id from live ids plus the persisted
  `herdIdHighWater` (`allocateHerdId`).
- Milking needs a delivered `milking_parlor` machine or a serviced robotic milker; collection
  returns `PREREQUISITE` naming `buy_machine` otherwise (`collectLivestock`).
- A bulk tank is *optional*: the capacity gate is enforced only when `herd.tankMachineId` is
  bound or a delivered `bulk_tank` exists (`bulkTankServiceable`, `bulkTankOccupancyLitres`).
- The `cooler_failure` event is reachable from the events catalog (`cooler_failure`, annual
  probability `0.25`, two-tick duration) read by `isEventActive` in `createLivestockSystem`.
- No public path exists for a dirty/unsanitized bulk tank or a tank-cleaning task: the
  `tank_check` care task in `care.ts#CARE_TASKS` has no dairy writer, and the tank machine is
  never worn by the dairy handlers (only the parlor is). This is a coverage gap, recorded in
  `findings-and-fixes.md`.

Result: **PASS** (all named failure families except tank hygiene have a live public path).
