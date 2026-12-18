# Gate 4 - Propagating

**Verdict: Partially functional.** Real spread paths reach paired equipment,
trucks, bins/dryer, lots, crops, workers, contractors and shared capacity, but
the machine-spill spread path has no trigger, and zoned harvest removes the
rock/stone spread into machine condition and downtime.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | Harvest, haul/delivery (`schedule_delivery`, `haul_load`, `settle_elevator`), storage (`manage_storage`), drying (`dry_batch`), contractor tools, workforce tools, incident tools (`respond_to_incident`). |
| Registration/availability predicate | `availableToolsForState` phase/domain filter; hauling requires truck fleet; `hire_contractor` additionally gated by the run external-labor policy. |
| Handler | `createHarvestWorkOrder`; `logisticsToolEntries`; `storageToolEntries`; `hireContractorToolEntry`; `operationsToolEntries`/`emergencyResponseToolEntries`. |
| Engine mutation | Header and combine wear from the same progressed hours; truck binding on orders; lot storage fields; co-storage risk stamps; contractor bookings; worker fatigue; pivot fire field/structure/labour writes. |
| Scheduler/Night caller | `runScheduler` (truck slots from `capacityResourcesForState`), `market-system.ts#createMarketSystem`, `storage-logistics.ts#advanceWetHoldingClocks`, `machinery-system.ts#settlePivotFireExposure`, `coop-system.ts#settleDueContractorBookings`. |
| Persisted state | Machine wear on both header and combine, order truck binding, `storedDay`/`handlingClass`/wet hours, `coStoredMateRiskIndexes`, contractor booked crew days, worker fatigue, structure condition. |
| Observation/alert | Truck double-booking refusal `TRUCK_DOUBLE_BOOKED`; storage heating/pest alerts; pivot fire exposure notice; co-storage grade at sale. |
| Recovery action | Isolate wet lot (`CO_STORAGE_ISOLATION_COST_CENTS`), bait pests, dry, book second truck, repair, incident playbook. |
| Buyer/disposal result | `effectiveGradeForLot` applies co-storage uplift at every outlet; `storagePestBuyerGate`; contractor standing. |
| Ledger/NAV settlement | Drying/commercial fees once-keyed; contractor expense/cash; fire liability once-keyed; NAV reads structure/machine/inventory state. |
| Exact source symbol | `machinery-system.ts#workingHeaderMachineId`; `scheduler/capacity.ts#truckDoubleBookingRefusal`; `drying.ts#coStoredMycotoxinRisk`; `storage-logistics.ts#advanceWetHoldingClocks`; `contractor-capacity.ts#contractorPoolCrewDays`; `emergency-response.ts#applyPlaybookAssetEffect`. |
| Evidence class | source-verified; capacity/contagion constants also committed-artifact in `lat.md/machinery-labor.md` and `lat.md/crop-operations.md`. No runtime probe. |

## Required spread checks

| Spread target | Result |
|---|---|
| Other header/combine | Header shares the order's progressed hours for wear; a header break pauses the shared order. Header configured through `machine.headerId` without being named in the order takes no wear (F-04-16). |
| Trucks | One truck cannot hold two live truck orders (`truckDoubleBookingRefusal`); truck slots derive only from serviceable `grain_truck` units. |
| Bins/dryer | Wet holding, bin capacity (`storageCapacityAvailable`) and co-stored risk propagate; drying batches derate and post once-keyed fuel/fee. |
| Lots | Co-stored mates inherit a capped risk share; isolation removes the uplift. |
| Crops | Pivot fire reduces standing crop; wet grain from harvest carries DON/sprout into later crops' sale grades. |
| Workers | Pivot fire adds operator fatigue; PPE discounts breakdown/injury hazard; crew hours bound dispatch. |
| Contractors | Custom combine is a per-service physical crew-day pool with a ceiling rate; a booking cannot conjure crews. |
| Shared capacity | Machine, crew and truck slots are single-sourced from fleet/payroll; a broken combine's slot is not converted into a phantom slot. |
| Machine spill to soil/water/worker | **No trigger**: `recordMachineSpill` has no caller (F-04-15). |
