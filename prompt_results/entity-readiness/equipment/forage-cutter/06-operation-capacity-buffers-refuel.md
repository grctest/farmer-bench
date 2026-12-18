# Stage 6: Operation, capacity, buffers and refuel

**Stage verdict: Fully functional.** Evidence classes: **source-verified**, **committed-artifact**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_forage` schedule/mow/rake/bale, `refuel` (`machinery-logistics.ts#refuelToolEntry`, order 73), `get_storage_status`, work-order creation. |
| Reachable | PASS | Storage and fuel gates are state-derived; `get_action_capacity` and `capacityTruthView` expose the governing constraint. |
| Executed | PASS | Scheduler posts work-order costs from catalog-aware fuel quote; Night machinery pass burns tank fuel and pauses dry orders. |
| Effective | PASS | `storageCapacityAvailable` gates bale intake; fuel burn 120¢/L + 15¢ delivery, 2%/5% bulk, 5 L reserve; condition/rate scale 5.5 ac/h. |
| Observable and recoverable | PASS | `STORAGE_FULL` with next-storage/sell enabling tool, `FUEL_EMPTY`/`FUEL_RESERVE_LOW`, `machine refuel — tank dry` pause reason. |
| Settled and durable | PASS | Balanced ledger postings, fuel tank and inventory persisted, post-invoke invariants. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; arithmetic source-verified. |

## Complete trace

- **Public tool/action & schema:** generation of `manage_forage` work orders (`registry-work-order-forage.ts`), `refuel` (`machinery-logistics.ts` line 796), `get_storage_status` (`storage.ts`), `get_action_capacity` (`scheduler.ts`).
- **Registration / availability:** all in `TOOL_REGISTRY` once; machinery and storage domains are dry-run wrapped; refuel phase `M/A/E`.
- **Handler / engine mutation:** `createOperationWorkOrder` publishes `areaRateAcH` from catalog 5.5 (`registry-work-orders.ts` lines 696–707) and `machinePhysicsForOrder` applies `machineWorkRateFactor` (`crop-operations.ts` line 437). `planForZoneRequest` computes hours/pass/distance so duration, fuel and wear share one capacity model (`crop-operations.ts#machinePhysicsForOrder`, line 384). Partial work stops at the stored boundary: `commitZone`/coverage track `progressPct = doneAcres/acres*100` and never double-count.
- **Fuel math (source-verified):** `machineFuelBurnL` (`machinery.ts` line 1552) = hours × rate × (1+calibration+terrain+quality), rounded to 0.01 L. `dieselQuoteCentsPerL` (line 1424) uses catalog/macro-aware base with `DIESEL_PRICE_CENTS_PER_L = 120` fallback; `deliveredFuelPriceCentsPerL` (line 1378) adds `FUEL_DELIVERY_FEE_CENTS_PER_L = 15`; `FUEL_BULK_DISCOUNT_TIERS` (`fuel-pricing.ts` line 16) = 5% at 1,000 L, 2% at 500 L, no stacking; `FUEL_TANK_RESERVE_L = 5` (machinery.ts line 1400); `fuelBurnAgainstReserve` (line 1493) enforces the floor.
- **Night caller:** `createMachinerySystem` burns only for the power unit (line 381–408), draws against reserve (line 413), and when dry adds the machine to `dry` (line 418). `nextWorkOrders` pauses the active order with reason `'machine refuel — tank dry'` (lines 588–600) instead of completing it. Low-reserve notice via `applyFuelReserveNotices` (line 2313).
- **Storage buffer:** `storageCapacityAvailable(used, capacity)` (`storage-logistics.ts` line 762) is the gate; `baleForage` (`forage.ts` lines 1080–1117) computes occupancy from persisted lots and refuses `STORAGE_FULL` with `nextStorage` or `enableTool: manage_forage/action: sell_forage`. `storageIntakeRuleReadout` (`storage.ts`) discloses that bale/grain intake is capacity-gated while mow/rake are not (the FORAGE-01 caveat).
- **Persisted state / invariants:** `fuelTankL`, `winterDiesel`, inventory lots, order progress; `assertStateInvariants` post-invoke and daily-totals invariants.
- **Observation / alert:** `get_storage_status`, `capacityTruthView` `fuel-buffer` kind, `lowFuelReserveObservation`, forage windrow `cureAdvice`/`daysToBaleWindow`.
- **Ledger / NAV:** `postWorkOrderCosts` debits fuel from catalog-aware quote; delivered fuel posts bulk-adjusted cost; inventory value persists in lots counted by scoring.

## Entity-specific checks

- The cutter has no grain tank (`grain_tank_bu: null`); the forage inventory/store is its buffer. Full storage refuses bale intake and leaves the windrow intact (no half-applied cut).
- 5.5 ac/h is the published `areaRateAcH`; condition scales via `machineWorkRateFactor`, and weather scales wear/fuel (stage 4). A partial field stops at the stored boundary through coverage/zone commit semantics.
- An empty tank pauses the pass with a refuel reason and posts no wear/hours on that tick; it does not silently complete.

## Findings

None at this stage. The storage-gate placement caveat is tracked as [FG-FORAGE-STORAGE (Medium)](findings-and-fixes.md#fg-forage-storage-medium) and is scored in stage 10. Back to the [pack index](README.md).
