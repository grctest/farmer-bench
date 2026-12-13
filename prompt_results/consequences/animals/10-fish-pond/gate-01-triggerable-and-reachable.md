# Gate 1 - Triggerable and reachable

Public pond build/stock/care/harvest/sell and Night paths must reach every feeding,
water, overstocking, timing, oxygen-gap and mortality case.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond` (care default, `aerate`, `treat`, `repair`, `ration`), `create_fish_harvest_work_order` |
| Registration/availability predicate | Tool registry always registers the entries; state predicates are internal (`ponds.length < MAX_FISH_PONDS`, owned field, stocked pond, worker available) |
| Handler | `cropAnimalExpansionToolEntries` -> `buildFishPond`, `stockFishPond`, `harvestFishPond`, `sellFish`, `fishPondStatus`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` |
| Engine mutation | `FishPondState` writes, `structures[]` pond entry, inventory fish lot, ledger |
| Scheduler/Night caller | `createAquacultureSystem` (`systems.ts` :120-130) -> `advanceAquacultureNight` |
| Persisted state | `extendedSystems.aquaculture.ponds`, `structures`, `inventory`, `ledger`, `notices`, `workOrders` |
| Observation/alert | `POND_WATER_SHORTAGE`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT`, `POND_MORTALITY`, `POND_HEALTH_ALERT`, `POND_CARE_DUE`, `POND_HARVEST_READY`, `POND_SEASON`; observation pond grade/oxygen/disease rows |
| Recovery action | `manage_fish_pond` care/ration, `aerate`, `treat`, `repair`; wait for water |
| Buyer/disposal gate | `fishLienSaleGuard` at the `sell_fish` tool; `fishLotConsumptionBlock` (shared `lotConsumptionBlock` + grade-C refusal) |
| Ledger/NAV settlement | `postLedgerEntry`; pond structure priced through `pondStructureConditionCents`; fish lot value in the inventory NAV bucket |
| Exact source symbol | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#harvestFishPond`, `#sellFish`, `#careForFishPond`; `src/farmbench/tools/registry/crop-animal-expansion.ts` |
| Evidence class | source-verified |

## Assessment

**Pass with gaps.** Every listed failure class is reachable: overstocking is refused
(`FINGERLING_CAP_EXCEEDED`), out-of-season stock/harvest (`OUT_OF_SEASON`), harvest
without an active matching order (`WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE`),
water shortage and oxygen/disease alerts, mortality, paid aeration/treatment/care.
Gaps carried to findings: pond structure condition never gates production
(FISH-N1); grade-C lots have no outlet (F3); the status readout does not publish
delivered water or shortage (F5).
