# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).** Propagation to paired headers,
trucks, bins, lots, workers and shared capacity is wired; the configured-header wear
gap (F-04) means a harvest that relies on the combine's stamped header propagates to
the combine but not to the header record.

## Required proof

| Field | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | `harvest_field`, `unload_grain`, `haul_load` (logistics), `sell_spot`/`settle_elevator`, `manage_storage` (`store_grain`), `configure_machine`, `hire_contractor`, `assign_task`. |
| Handler | `registry-work-order-harvest.ts` sets `effectData.headerId`; `unloadGrainToolEntry` binds onboard lots to the destination bin; `crop-haul.ts#applyHaulWorkOrder`; `storage.ts` intake; `machinery.ts#configureMachineToolEntry` stamps `headerId` on the combine. |
| Engine mutation | `workingHeaderMachineId` makes a bound header accrue the same progressed hours; `applyHarvestDowntime` sets `readyTick`/`outOfService` on the combine; `machineCapabilityVerdict` blocks a harvest if the header is grounded/out-of-service; `applyHarvestCompletion` writes `grainTankBu` capped at capacity; `BIN_FULL` requeues the order if no bushel capacity remains; scheduler's `truckSlots`/`boundTruckSlots` gates truck operations. |
| Scheduler / Night caller | `createSchedulerSystem` derives `CapacityResources` (crew, machines, trucks), re-validates the verdict each tick and pauses on `MACHINE_OUT_OF_SERVICE`/`GRAIN_TANK_FULL`; `createMachinerySystem` iterates machines matched by `workingHeaderMachineId`. |
| Persisted state | Combined machine state, header machine state, `field.cropStand`, lot `storageStructureId`, `harvestLog`/`harvestSummaries`, `workOrders[].status/pausedReason`, `grainTankBu`, `truck` resource usage. |
| Observation / alert | `GRAIN_TANK_FULL` notice names `unload_grain`; `BIN_FULL` notice names `sell_grain`/`build_structure`; `MACHINE_BREAKDOWN`/`MACHINE_GROUNDED` name `repair_machine`; stated header `MACHINE_OUT_OF_SERVICE` pause message is emitted (`verdict.code`); harvest lodging/stone alerts on the field. |
| Recovery action | `unload_grain`, `sell_spot`/`settle_elevator` to free bin, `build_structure` (`grain_bin_hopper`), `repair_machine` (combine or header), `configure_machine` to swap header, `hire_contractor` for custom combine capacity. |
| Buyer / disposal gate | Lot quality truth travels with the lot to the elevator/spot settlement; header/combine resale and lien gates (`sell_machine`) consume the same condition/resale basis. |
| Ledger / NAV settlement | Repair/rock/stone/fire/spill postings; grain tank/unload does not post cash; selling grain posts `cash`/`crop_sales`; `computeNav` sums all machine `resaleValueCents` including headers. |
| Exact source symbol(s) | `src/farmbench/engine/machinery-system.ts#workingHeaderMachineId`, `#createMachinerySystem`; `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`; `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/harvest.ts#applyHarvestDowntime`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`. |
| Evidence class | `source-verified`. |

## Propagation paths proved

- **Paired header** — a bound header takes the same `lastProgressHours` wear, uses its own
  `headerBreakageHazard`, and its `outOfService`/`grounded` state blocks the combine through
  `machineCapabilityVerdict`. **Gap (F-04):** only when `order.effectData.headerId` or
  `order.configuredHeaderId` is present; the capability gate also consults
  `machine.headerId`/`machine.configure?.headerId`, so the wear path can be skipped while the
  scope check is satisfied.
- **Trucks / shared hauling** — truck operations require a free `truckSlots` slot and a
  truck-bound order cannot double-book (`TRUCK_DOUBLE_BOOKING_CODE`); when haul capacity is
  consumed, bin headroom drops and harvest eventually queues on `BIN_FULL`.
- **Bins / dryer** — `storageCapacityAvailable` bounds every bin intake; a full bin pauses
  harvest with `BIN_FULL`; wet lots carry a wet-holding clock; co-stored mycotoxin risk is
  stamped Nightly by `applyCoStoredRiskIndexesNight`.
- **Crew / shared capacity** — `capacityResourcesForState` derives crew slots; `repair_machine`
  consumes 4 crew hours at the yard; operator qualification/fatigue gates haul/harvest.
- **Fields / other crops** — lodgement and stone alerts feed the same `field.stoneLoad` and
  weather state used by other crops in rotation; `stone_pick` lowers the load for later crops.
