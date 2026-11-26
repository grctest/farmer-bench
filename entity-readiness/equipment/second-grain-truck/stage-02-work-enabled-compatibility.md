# Stage 2 — Work enabled and compatibility

This stage asks whether the second truck is bound as a haul-capable unit, whether haul checks payload/GVW/spring-axle/CDL, and whether two trucks can actually work two distinct loads in the same tick and move bushels to the buyer/bin.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| Catalog declares `haul`, `unload_grain`, `transport_machine` and 25-short-ton payload for the second truck | committed-artifact | `equipment.json:288-292` | Exposed | Pass |
| `checkMachineConfigure` validates power/attachment capability, not work-type or truck identity | source-verified | `engine/machinery.ts:463-524`; `tools/registry/machinery-configure.ts:143-160` | Effective | Partial |
| `machineCapabilityVerdict` uses a **fleet-wide** capability set; per-machine capability is checked only for `spray`/`harvest` | source-verified | `engine/scheduler/machine-capability.ts:107-118`, `:122-140` | Effective | **Fail (F-SGT-04)** |
| `haul_load` default machine is the first serviceable machine of any kind | source-verified | `tools/registry/logistics.ts:760-765` | Reachable | **Fail (F-SGT-04)** |
| Two haul orders can be active in one tick: `truckSlots` counts serviceable trucks; second truck raises slots 1→2 | source-verified | `engine/scheduler/capacity.ts:53-68`, `:94-105`; `engine/scheduler/index.ts:684-738` | Executed | Pass (slot level) |
| Each haul work order binds exactly one machine (`machineId` singular) and one operator | source-verified | `engine/scheduler/index.ts:740-759`; `engine/state/invariants.ts:462-465`, `:842` | Executed | Pass |
| Payload → bushels converter exists (`truckCapacityBu`, 25 short tons × 2,000 lb / 56 lb) but is only reported in `haul_load` data, not enforced on the bound machine | source-verified | `engine/elevator.ts:27-35`, `:50-56`; `logistics.ts:832-833` | Effective | **Fail (F-SGT-04)** |
| GVW 80,000 lb, `axleLimitLb` 15,000 lb Feb–Apr, `springFrostRestrictionsActive` have no callers | source-verified | `engine/calibrated-livestock.ts:445`, `:448`, `:476-489`; re-export `engine/machinery.ts:3-9`; no call sites in `src/` | Effective | **Fail (F-SGT-04)** |
| CDL gate exists but reads caller-supplied `distanceKm` at activation and exempts the owner | source-verified | `tools/registry-work-order-activation.ts:266-310`; `engine/scheduler/index.ts:246-256`, `:293-304` | Effective | **Fail (F-SGT-05)** |
| Grain actually moves: `applyHaulWorkOrder` debits source lot, mints an elevator lot, posts 3¢/bu handling, increments tickets | source-verified | `engine/crop-haul.ts:24-110`; callers `engine/crop-completion.ts:1452-1454` and `engine/crop-operations.ts:1007-1009` | Effective | Pass, with F-SGT-01 double-settlement defect |
| Two trucks to two destinations: all buyer ids canonicalize to one `elevator` receiving key | source-verified | `logistics.ts:112-124`, `:357-401`, `:444`, `:888` | Effective | **Fail (F-SGT-03)** |

## Full trace

**Public tool / action and exact schema.**

- `haul_load` (`domain: logistics`, `action: haul`, `phase: M/A/E`), `tools/registry/logistics.ts:617-852`. Schema keys (`input-schema-fallbacks.json#tools.haul_load`) include `fieldId`/`field_id`, `lotId`/`lot_id`, `bushels`/`qty`/`quantity`, `dest`, `machine_id` (alias-normalized to `machineId`), `operator_id`/`operator`. There is no `machineId` camel key in this tool's per-tool table, but `COMMON_TOOL_ARG_KEYS` supplies it (`input-schema-fallbacks.ts:436-437`) and `TOOL_ARG_ALIASES` normalization handles snake input.
- `activate_work_order` (`tools/registry-work-order-activation.ts:266-310`) accepts `id`, `machineId`, `operatorId`, and — problematically — `distanceKm`/`distance_km`.
- `sell_spot` with `scheduleHaul: true` calls `scheduleHaulBooking` (`markets-tool-sell-spot.ts:222-248`); its `truckId` only triggers scheduling (F-SGT-07).
- `create_haul_work_order` via `createOperationWorkOrder` (`tools/registry-work-orders.ts:184`) carries `effectData: { kind: 'haul_grain', lotId, bushels, dest }` (`logistics.ts:742-752`).

**Registration / availability predicate.** One registration each (`grep name:` confirmed). `haul_load` has no `available`/`prerequisite` predicate; `hire_contractor` is gated by `externalLaborAllowed` (`registry.ts:510-512`). Dry-run wrapping covers `logistics`? No — `DRY_RUN_DOMAINS` (`registry.ts:198-209`) does **not** include `logistics`, so `haul_load` has no dry_run preview, while machinery tools do. All are provider-visible (no placeholder).

**Handler.** `haul_load.invoke` (`logistics.ts:626-850`): validates field and lot (bushel units), bushels ≤ lot quantity, same-day `schedule_delivery` booking (`SLOT_REQUIRED`, `:683-701`), computes `truckLoadsForBushels`, `freightCostCents` (185¢/km × loads, `elevator.ts:45`, `:71`), checks cash, computes unified receiving queue and queue wait, consumes delivery bookings, creates the haul work order, chooses `machineId` (caller or first serviceable machine), calls `activateOperationWorkOrder`, posts freight to `marketing`/`cash` ledger, returns `activationCode`, `truckCapacityBu`, `queueWaitHours`, `queuedBu`.

**Engine mutation.** `applyHaulWorkOrder` (`crop-haul.ts:24-110`) is the real bushel movement: removes `effectData.bushels` from the source lot, appends a received lot with `storageStructureId: 'elevator'`, `buyerId: dest`, carries moisture/test-weight/grade/wet-holding/drying provenance, posts a storage/cash handling fee, increments `state.elevator.tickets`. It is invoked from two completion paths (see F-SGT-01).

**Scheduler / Night caller.** `createSchedulerSystem` (`scheduler/index.ts`) pumps queued orders (`runScheduler`), gates haul on `boundTruckSlots(workingOrders) < truckSlots` (`:730-738`), binds an available machine and qualified operator (`:740-759`), advances progress, posts `workOrderFuelBurnL` fuel costs (`:1566-1585`), then completes effects (`:1611-1690`). `engine/machinery-system.ts:159-260` applies wear/fuel/breakdown per bound order; `:262-290` pauses broken/dry orders.

**Persisted state + invariants.** WorkOrderState.machineId/operatorId non-null for active orders (`invariants.ts:462-465`), bound machine IDs unique (`:842`), inventory lot IDs unique (`:806-809`), `haul_grain` effect shape validated (`invariants-foundation.ts:796-798`).

**Observation / alert.** `buildObservation` surfaces work orders and proposing alerts (`lat.md/tools.md` / `engine/observe.ts`), `get_observation` reports `work_order` alerts; `observe-alerts.ts:717-726` names `schedule_maintenance` for due machines; `MACHINE_BREAKDOWN → repair_machine` at `observe-alerts.ts:1499`.

**Ledger / NAV settlement.** Freight → `marketing`/`cash` (`logistics.ts:788-804`); handling fee → `storage`/`cash` (`crop-haul.ts:42-50`); sale at `settle_elevator` marks to engine market price (`logistics.ts:1023-1041`) — no caller price on the lot path.

## Gate assessment

- **Exposed — pass.** Tools and schemas present once; catalog advertises the right capabilities.
- **Reachable — partial.** The second truck is reachable only if the agent passes its `machine_id` explicitly; the default binding ignores truck identity.
- **Executed — pass.** Synchronous mutation + scheduler work orders; no runtime probe.
- **Effective — fail.** No truck-specific binding gate; payload/GVW/axle/frost unenforced; CDL bypassable; shared receiving queue caps benefit.
- **Observable and recoverable — partial.** Rejections exist (`SLOT_REQUIRED`, `SLOT_FULL`, `DELIVERY_DEFERRED`, `REGULATORY_BLOCK`) but do not disclose the truck-specific reason because the truck is never checked.
- **Settled and durable — fail for parallel hauls** because of F-SGT-01 (duplicate lot id / spurious failed settlement).
- **Repeatable and economical — fail** on the shared receiving bottleneck (F-SGT-03).

Evidence class: **source-verified** + **committed-artifact**; runtime **not re-probed**.
