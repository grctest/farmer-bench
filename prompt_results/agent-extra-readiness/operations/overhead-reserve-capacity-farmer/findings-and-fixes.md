# Findings and fixes — overhead reserve capacity

Verdict **READY-WITH-GAPS**: the reserve and slot caps really bound dispatch, but the capacity
report is not a free-slot report.

## F1 [Medium] `get_action_capacity` overstates free operator slots and hides truck binding

- **Where:** `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` returns `schedulableCrew: crewAfterReserve.slots` (:215-220,270) and `trucks: resources.trucks` (:271) without subtracting bound operators or trucks. Contrast `schedulableMachines` (:244-247), which nets `boundMachines`. The real caps are `registry-work-order-activation.ts:1017-1065` (`boundOperatorIds`) and `scheduler/index.ts:1261-1266` (`boundTruckSlots`).
- **Why:** an agent planning from the report can over-book operators/trucks and get late queues.
- **Fix:** report `freeOperatorSlots = max(0, slots - boundOperatorIds(holdingOrders).length)` and `freeTruckSlots = max(0, resources.trucks - boundTruckSlots(holdingOrders, state))`.
- **Evidence:** source-verified.

## F2 [Low] `schedulableCrewSlots` does not enforce any slot cap

- **Where:** `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` (:759-772). Internal callers: none (only public re-exports at `public/engine.ts:806`, `public/engine-operations.ts:142`).
- **Why:** the name/doc imply a machine/truck cap it never computes; the real cap is elsewhere.
- **Fix:** rename to `crewSlotsAfterOverheadReserve` or implement and call the real cap.
- **Evidence:** source-verified (grep of callers).

## F3 [Low] Per-phase reserve parameter is never used

- **Where:** `capacity.ts#overheadReserveHoursForState(state, phase = 'field')` (:514-516); every caller passes only `state` (`scheduler/index.ts:708`, `registry/scheduler.ts:213`, `herd-work.ts:227`).
- **Why:** the per-phase reserve table is dead and every phase gets the 'field' reserve.
- **Fix:** pass `clock.phase` or remove the parameter.
- **Evidence:** source-verified.

## F4 [Low] Queue outcome looks like success

- **Where:** `registry-work-order-activation.ts:1053-1065` returns `code: 'OK'` with `queuedReason`.
- **Why:** agents keying on `ok` believe the order is running.
- **Fix:** return a distinct `QUEUED` code and an estimated dispatch phase.
- **Evidence:** source-verified.

## F5 [Low] `DEFAULT_CAPACITY_RESOURCES` merge precedence is undocumented

- **Where:** `capacity.ts#DEFAULT_CAPACITY_RESOURCES` (:62-66) merged by `capacityResourcesForState`; used bare at `herd-work.ts:212`, `observe-views.ts:2104,5304`.
- **Fix:** document precedence and use a zero baseline for pure derivation.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the overhead reserve is state-derived (workers, assets, livestock, duties, automation) and deducted per phase in the scheduler, activation and herd paths (capacity.ts:514-545,598-633; scheduler/index.ts:708-711; activation.ts:1019-1030).
- **source-verified** machine/attachment exclusivity and operator saturation queue orders (activation.ts:1029-1065).
- **source-verified** truck slots cap dispatch (`boundTruckSlots`, scheduler/index.ts:1261-1266).
- **source-verified** the capacity tool reuses production derivation functions (scheduler.ts:199-270).
