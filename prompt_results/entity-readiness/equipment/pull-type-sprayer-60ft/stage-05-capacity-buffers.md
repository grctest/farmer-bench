# Stage 5 — Operation, capacity, buffers and refuel

**Stage verdict:** Partially functional. Chemical inventory is reserved and debited once, work-order progress is capacity-bounded, and tractor diesel burn is charged through the fuel regime with no phantom sprayer fuel. But the 18.3 m boom / 7 ac/h capacity are catalog-only (plans use 6 m / 6 kph), there is no water-tank buffer, and a short chemical tank is a bare rejection without a refill queue or enabling tool.

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 5.1 | 18.3 m width and 7 ac/h present in catalog | source-verified | `equipment.json:147,149` | Exposed | Pass |
| 5.2 | Work-order plan uses caller/operation defaults 6 m and 6 kph, not catalog width/capacity | source-verified | `registry-work-orders.ts:316-326`; `physics.ts#planOperation:66-99`; `acres_per_hour` has no engine consumer | Effective | **Fail** — SPS-60-03 |
| 5.3 | 0.5 h attach time charged as switch travel at 8 kph | source-verified | `machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`, `#checkMachineConfigure:514-521`; activation `:643-652` | Effective | Pass on explicit attach |
| 5.4 | Chemical inventory reserved at booking and debited once at completion | source-verified | `registry-work-orders.ts:1038-1052`; `crop-operations.ts:500-529` | Settled | Pass |
| 5.5 | Short chemical tank → `INSUFFICIENT_INVENTORY`, no queue/enabling tool | source-verified | `registry-work-orders.ts:1046-1051` | Observable+recoverable | **Fail** — SPS-60-06 |
| 5.6 | No water-tank buffer; `waterVolumeLPerAc` only feeds coverage efficacy | source-verified | `crop-operations.ts:563-568`; `application-constraints.ts#sprayerCoverageFactor:877-916`; only store is effectData | Effective | **Fail** — SPS-60-06 |
| 5.7 | Capacity bounded by crew/machine slots; orders queue instead of running free | source-verified | `registry-work-order-zones.ts#bindRunnableCropWorkOrder:274-368`; `scheduler/capacity.ts#phaseCapacity` | Executed | Pass |
| 5.8 | Tractor diesel burn via `machineFuelBurnL` and yard diesel price | source-verified | `machinery-system.ts:192-203`; `machinery.ts#machineFuelBurnL:971`; `fuel-pricing.ts#fuelDeliveryCostCents`; `registry/machinery-logistics.ts:217` | Settled | Pass |
| 5.9 | No phantom sprayer fuel: sprayer has `fuel_capacity_l:null` → no fuelTankL | source-verified | `equipment.json:164`; `scenario.ts:365-371`; `machinery-system.ts:192` (guard `fuelTankL !== undefined`) | Effective | Pass |
| 5.10 | Condition work-rate factor reduces productive hours | source-verified | `scheduler/index.ts#machineWorkRateFactor call:598-602`; `machinery.ts#machineWorkRateFactor:214` | Effective | Pass **only for bound machine** — SPS-60-01 |

## Full end-to-end trace

**Public tool/action + exact schema.** `spray_field` accepts `rateLPerAcre`, `waterVolumeLPerAc`, `implementWidthM`, `speedKmh`, `machineId`, `operatorId`; `refuel` / `buy_fuel` via machinery-logistics and logistics tools; `get_machinery_status` reports fuel/condition.

**Registration / availability predicate.** Registered once; no phase/state gate blocks machinery refuel or spray creation beyond `M/A/E`; `TOOL_REGISTRY` uniqueness (`registry.ts:432-441`).

**Handler.** `createSprayWorkOrder` computes `requestedL = rate × acres`, rejects if `requestedL > availableL`, records `sprayRate`/setup on the order (`registry-work-orders.ts:1038-1052,1148-1168`). `createOperationWorkOrder` builds the implement plan from `numberArg(input,'implementWidthM',6)` and `speedKmh` default 6 (`registry-work-orders.ts:316-326`). `applySprayWorkOrderCore` finds matching lots and debits inventory value once at completion (`crop-operations.ts:500-529`).

**Engine mutation.** Work-order progress via `advanceWorkOrder` uses `areaRateAcH` from the plan (`scheduler/work-orders.ts:445,847-863`); productive hours scaled by `machineWorkRateFactor(machine.condition)` of the **bound** machine (`scheduler/index.ts:598-602`). Fuel burn drawn only for machines with `fuelTankL` (`machinery-system.ts:192-258`).

**Scheduler/Night caller.** `runScheduler` advances active spray orders each tick; `createMachinerySystem.run` posts fuel/wear and pauses orders on dry tank or breakdown (`machinery-system.ts:262-290`).

**Persisted state + invariants.** `order.plan.areaRateAcH`, `lastProgressHours`, inventory lot quantities/values; `assertStateInvariants` checks non-negative safe-integer lots and operation/effect coupling (`invariants.ts:11,896-902`).

**Observation/alert.** `get_machinery_status` exposes condition/hours/delivered; `observe` exposes `pendingInputs` for undelivered orders (not spray chemical shortfall); `INSUFFICIENT_INVENTORY` returns productId/requestedL/availableL but no `enablingTool`.

**Ledger/NAV settlement.** `crop_protection` debit / `inventory` credit at completion (`crop-operations.ts:510-529`); diesel yard purchases post through `fuel` account (`registry/machinery-logistics.ts:217`); machinery NAV via resale (`scoring.ts:461`).

**Exact source symbols.** `tools/registry-work-orders.ts#createOperationWorkOrder:316`, `#createSprayWorkOrder:893`; `engine/physics.ts#planOperation:66`; `engine/crop-operations.ts:500-529`; `engine/scheduler/index.ts:598`; `engine/machinery.ts#machineFuelBurnL:971`, `#machineWorkRateFactor:214`; `engine/machinery-system.ts:192-258`; `engine/fuel-pricing.ts#fuelDeliveryCostCents`.

## Findings raised here
- **SPS-60-03 (High)**, **SPS-60-06 (Medium)**, SPS-60-01 (Critical, carried).
