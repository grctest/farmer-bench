# 04 — Breakdown and grounding

## Scope

Do `rollBreakdown` / `machineGrounded` actually remove a slot (not just a flag),
and do paused orders resume on repair?

## Contract (docs)

- `lat.md/machinery-labor.md#Machinery wear`: `rollBreakdown` and
  `machineGrounded` gate availability; `machineWorkRateFactor` is 0 below 40;
  repair resumes the persisted paused order list.
- `lat.md/scheduler.md#Capacity`: `capacityResourcesForState` counts only the
  serviceable fleet, so grounding rebinds slots.

## Source trace

- `src/farmbench/engine/machinery.ts#rollBreakdown` (L433) — live caller
  `src/farmbench/engine/machinery-system.ts#createMachinerySystem` L502
  (breakdown block L502-560) and `registry-livestock.ts` L1862.
- `src/farmbench/engine/machinery.ts#breakdownHazard` (L288) — live caller
  `machinery-system.ts` L465 (plus cold-start and neglect uplifts).
- On a breakdown the system (L502-560) writes `outOfService: true`,
  `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`,
  `workshopJobId`, and pauses the bound order via
  `pauseWorkOrder(order, 'operator', 'machine breakdown', ...)`.
- `src/farmbench/engine/machinery.ts#machineGrounded` (L767) — live callers in
  `capacity.ts`, `machine-capability.ts`, `scheduler/index.ts`,
  `observe-views.ts`, etc.
- `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` (L1122) clears
  `outOfService` when `readyTick <= completedClock.ticks` and emits
  `REPAIR_COMPLETED`.
- Resumption: `src/farmbench/engine/scheduler/index.ts` L1891 ("Repaired-machine
  recovery") re-queues a `paused_operator` order with `pausedReason ===
  'machine breakdown'` once the machine is serviceable again.

## Runtime evidence (seed 1)

`probes/probe-02-wear-breakdown.seed1.ts`:

- A real breakdown occurred naturally on the first `end_phase` (seed 1, tick 0):
  `row_crop_tractor_150` → `outOfService: true`, `readyTick: 8`,
  `repairTimeDays: 2`, `partsStatus: 'in_stock'`, `repairVendor: 'dealer'`,
  `workshopJobId: 'WS-row_crop_tractor_150-0'`.
- The bound order paused with `status: 'paused_operator'`,
  `pausedReason: 'machine breakdown'`, `progressPct: 65.5`.
- Slot effect: `get_action_capacity` `machines` 10 → **9**
  (`schedulableMachines: 8`, `boundMachines: 1`).
- Repair completion (after shortening `readyTick` to the current tick and one
  more `end_phase`): `outOfService: false`, `readyTick: null`, capacity back to
  **10**, notice `REPAIR_COMPLETED`.
- Grounding (`condition: 30` injection): `grounded: true`, capacity drops to 8,
  `get_observation` row `available: false`, activation refused with
  `MACHINE_OUT_OF_SERVICE` `reason: 'grounded_until_serviced'`.

## What works

- Breakdown removes a real machine slot via `outOfService` (not a cosmetic flag).
- Grounding removes a real slot and blocks activation.
- Downtime is enforced by `readyTick` (2 days for this breakdown), not by the
  cash ledger.
- `REPAIR_COMPLETED` is emitted and the slot returns.

## Gaps

1. **No breakdown notice.** The notices array after the breakdown tick was empty
   (`breakdownNoticePresent: false`). Grounding emits `MACHINE_GROUNDED`, but a
   breakdown never does. The agent only sees it via
   `get_machinery_status.outOfService` or the order's `pausedReason`.
2. **No repair charge for breakdown.** The `machineRepairQuote` computed in the
   breakdown block is used only for `days`; no `postLedgerEntry` is made at
   breakdown or at `completeReadyRepairs`. Probe-02 shows repairs delta of only
   500c (the work-order wear debit) and 0c at completion. This contradicts the
   docs' "repairs price … into one record … is exactly the repairs-account debit
   `repair_machine` posts". See F2.
3. **Resume is deferred.** Immediately after `REPAIR_COMPLETED` in the same tick,
   the order was still `paused_operator`; the `scheduler/index.ts` L1891 recovery
   loop runs on a subsequent scheduler pass. An agent inspecting right after the
   notice may believe the order is stuck.
4. `repairResumeWorkOrderIds` is empty for a breakdown (only manual `repair_machine`
   captures `pausedWorkOrderIdsForMachine`). This is why resumption relies on the
   pausedReason branch instead of the deterministic list.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: slot removal is real; breakdown is silent and free
