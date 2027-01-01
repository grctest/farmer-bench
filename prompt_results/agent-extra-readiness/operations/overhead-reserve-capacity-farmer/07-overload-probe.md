# 07 — Overload probe: do excess orders queue instead of over-binding?

**Result: works.** With more orders than slots the scheduler binds only what
the crew/machine formula allows, queues the rest and emits an actionable
`CAPACITY_SHORTFALL` notice.

## Probe

`probes/probe-02-overload-and-net.seed1.out` Part B: a seed 1 state with
1 crew and 10 machines, given 4 `queued` till orders and 5 field hours:

- `activeAfterDispatch = 1` (`WO-OVERLOAD-0`)
- `queuedAfterDispatch = 3`
- three `CAPACITY_SHORTFALL` notices, e.g. "WO-OVERLOAD-1 remains queued: no
  free qualified operator or machine; hire_contractor can cover till as till
  from the contractor market"

The notice is emitted once per order (guarded by an existing-notice check
with `notice.message.startsWith(order.id + ' ')` in
`src/farmbench/engine/scheduler/index.ts`), and it names the enabling tool
(`hire_contractor` where a contractor service exists, else
`get_action_capacity`).

## Tool-level overload

`probes/probe-02-overload-and-net.seed1.out` Part A: three till orders
against one configured tractor + the owner:

- `WO-001` activates (`OK`, `active`)
- `WO-002` and `WO-003` are refused with `MACHINE_BUSY` at activation time
  (`boundMachineIds(otherOrders).includes(machineId)` in
  `src/farmbench/tools/registry-work-order-activation.ts`)
- they stay `proposed` — the activation tool is a hard binding gate, the
  scheduler is where the queue lives.

## Truck-slot overload

`probes/probe-03-truck-slots.seed1.out`: with one truck bound to an active
haul order (400 acres so it does not complete in one tick), a second queued
haul order is held `queued` by the `boundTruckSlots(...) >= truckSlots`
check. The truck slot bound is real and does not over-bind.

## Observation

The reported `schedulableCrew` in Part A is still `1` after `WO-001` binds
(F1): overload is enforced, but the tool does not warn the agent about it
up-front — the agent only learns from the `MACHINE_BUSY` / `phase_capacity`
result.

## Evidence classes

`source-verified`, `runtime-probed` (`probe-02`, `probe-03`).
## Post-fix (2026-12-31)

Resolved: `get_action_capacity` now nets `boundOperators` into `schedulableCrew`/`schedulableBindableCrew`, publishes `truckSlots`/`truckSlotsBound`/`truckSlotsFree` and `dispatchSlots`, and distinguishes `phaseCrewHours` from `availableCrewHours`; `schedulableCrewSlots` now matches dispatch. See [README.md](README.md) and [findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-fix-verification-2026-12-31).
