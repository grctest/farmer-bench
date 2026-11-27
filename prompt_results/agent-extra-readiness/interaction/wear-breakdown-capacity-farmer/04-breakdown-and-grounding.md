# Stage 4 — Breakdown and grounding

## Question

Do `rollBreakdown` / `machineGrounded` remove a real slot (not just a flag), and do paused orders resume on repair?

## Intended contract (docs)

`lat.md/machinery-labor.md#Machinery wear` (line 11) names `breakdownHazard`, `rollBreakdown`, `machineGrounded` and `repairMachine` as the failure/recovery chain. `lat.md/tools.md#Observations` (line 24) promises that a `paused_operator` order with reason `machine breakdown` surfaces an alert naming `repair_machine` and `activate_work_order`. `lat.md/scheduler.md#Carry-over and resume` (line 41) says an operator pause is never auto-resumed; `lat.md/scheduler.md#Capacity` says grounding rebinds slots.

## What works

- Breakdown is live. `src/farmbench/engine/machinery-system.ts#createMachinerySystem:118` computes `breakdownHazard` (line 170) and calls `rollBreakdown` (line 186) on machines with a real active order; the breakdown branch sets `outOfService: true`, a `readyTick` and `partsStatus`, and applies heavy wear (lines 198+).
- probe2/probe2b crafted a seed-1 state with `utility_tractor_75` at condition 12 and an active 8-hour till order. `breakdownHazard` = 0.1156; `rollBreakdown('1', day, …)` was true on day 1; the machinery tick set `outOfService: true`, `readyTick: 20`, condition 10.4, and paused the order with `status: "paused_operator"`, `pausedReason: "machine breakdown"`. Slots fell 10→9 and `get_action_capacity` reported 9 — a real slot removal.
- `get_machinery_status` surfaced `outOfService: true`, `grounded: true`, `readyTick: 20`, `partsStatus: "in_stock"` for the broken machine (probe2).
- Paused orders are **not** auto-resumed, as documented: probe2b left the order `paused_operator` even after the machine cleared `outOfService`, and the observation alert names both `repair_machine` and `activate_work_order` (probe3) so the agent has an explicit recovery path.

## What is broken or missing for an AI agent

- **Breakdown emits no notice and no cost at the event.** probe3's seed-1 breakdown showed `cashDelta: 0`, `repairsDelta: 0`, `postingDelta: 0`, `noticeDelta: 0` and no breakdown notice code; the only agent-visible trace is the paused-order alert. The slot is removed silently relative to the machine's own record. This is the suspected advisory seam confirmed.
- **"Repair completed" is a false recovery signal.** `src/farmbench/engine/machinery-system.ts#completeReadyRepairs:423` (called at line 129) clears `outOfService` and strips `readyTick` when the clock reaches it (line 441), and emits `REPAIR_COMPLETED` (line 457) — but it never restores condition. probe2b: after 5 ticks the machine was `outOfService: false` with a `REPAIR_COMPLETED` notice, yet condition remained **10.4**, `machineGrounded` was still **true**, and slots stayed at **9**. An agent trusting the notice would believe the machine is back in service when it is not.
- `capacityResourcesForState` still floors at one slot (stage 1), so a fleet of one broken machine reports 1 slot even though activation rejects it — a second false-availability signal.

## Fix

1. In the breakdown branch of `createMachinerySystem` (around lines 186–210), post a real repair/breakdown cost with `applyEffects` and emit a `MACHINE_BREAKDOWN` notice via `addNoticeOnce` (same pattern as lay-up at lines 930–937), so the slot loss is observable and priced.
2. In `completeReadyRepairs` (line 423), either restore condition to at least the grounding threshold before clearing `outOfService`, or change the notice to a neutral `DOWNTIME_ELAPSED` and keep a `grounded: true` notice; require an explicit `repair_machine`/`manage_shop` action to clear grounding. Add a regression test that no `REPAIR_COMPLETED` notice is emitted while `machineGrounded(machine)` is true.

## Evidence citations

`src/farmbench/engine/machinery.ts#breakdownHazard:157`, `#rollBreakdown:180`, `#machineGrounded:325`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem:118,170,186,198`, `#completeReadyRepairs:423,441,457`, `src/farmbench/engine/scheduler/capacity.ts:55`, `src/farmbench/engine/observe.ts#buildObservation:667`; `--seed 1` `probe2.ts` (`breakdown`), `probe2b.ts` (`breakdownAutoRecovery`), `probe3.ts` (`breakdownFinance`).
