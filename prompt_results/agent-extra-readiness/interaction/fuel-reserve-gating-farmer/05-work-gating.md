# Stage 5 — Work gating

**Verdict: WORKS-WITH-GAP.**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/scheduler.md#Scheduling loop` and `#Carry-over and resume`: the scheduler
enforces qualification, truck-slot, fatigue and machine gates; a manual
`resume_work_order` re-validates gates; paused orders carry bounded resume rules.
`lat.md/machinery-labor.md#Fuel and logistics` names the reserve as the floor.

## What works — a dry tank does not run work

- **Dispatch gate.** `engine/scheduler/index.ts#runScheduler` calls
  `machineCapabilityVerdict` for queued candidates (:1221–1233; via
  `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, FUEL_EMPTY at
  :290–305) and re-validates already-active orders every tick (:1044–1069). A dry
  machine's order is paused (not failed) with code `FUEL_EMPTY` and an emitted
  notice whose data carries `enablingTool:'refuel'`.
- **Preflight gate.** `tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  (:961–996) refuses activation with `FUEL_RESERVE_INSUFFICIENT` when the projected
  session burn exceeds `usableL`, so a nearly dry tank cannot even take a new
  order. Caller chain: handler → `lowFuelReserveObservation`
  (`engine/machinery.ts`, :1470) → `workOrderFuelBurnL`
  (`engine/machinery-system.ts#workOrderFuelBurnL`, :873, :973).
- **Dry-burn pause.** `engine/machinery-system.ts:413–420` marks a machine `dry`
  when requested burn exceeds usable litres; :511–517 returns the capped tank with
  no wear/hours; :588–600 pauses the active order with pausedReason
  `'machine refuel — tank dry'`.
- Cold-start variant: `COLD_START_REFUSED` with `enablingTool:'refuel'`
  (`machine-capability.ts:270–288`).
- The governing constraint is visible through `get_action_capacity`
  (`engine/scheduler/capacity.ts#capacityTruthView`, :1039–1067 →
  `#capabilityConstraint`, :883–900 → `kind:'fuel-buffer'`).

## What is broken or missing for the agent

- **M3 — the resume path does not surface or re-check fuel.**
  - `tools/registry/scheduler.ts#get_work_order_resume` (:1176–1245) calls
    `engine/scheduler/carry-over.ts#autoResumeDecision` (:638–729). `ResumeDecision`
    has no fuel code (codes: WORK_ORDER_PAUSED, NO_OPERATOR, FIELD_NOT_TRAFFICABLE,
    SMOKE_RESTRICTED, LIGHTNING_WINDOW, WEATHER_WINDOW_CLOSED — :578–599). A
    dry-fuel pause is stored as `paused_operator`, so the tool returns
    `action:'hold', code:'WORK_ORDER_PAUSED', reason:'operator pauses are never
    resumed automatically'` — it does **not** say the tank is dry or name `refuel`.
  - `tools/registry/scheduler.ts#resumeContextFor` (:1545–1568) sets
    `allowOperatorResume: true`, so a manual resume lifts that pause;
    `#resumableMachineFor` (:1580–1622) checks condition/out-of-service/claim/
    capability but **not** `fuelTankL`. The order reactivates on a dry tank and is
    only paused again at the next scheduler tick by the capability verdict
    (`scheduler/index.ts:1044–1069`). The preflight gate is likewise bypassed on
    resume.
  - Mitigation: `get_machinery_status` and the `FUEL_RESERVE_LOW` notice do show
    reserve state (`registry/machinery.ts:727–747`;
    `machinery-system.ts:2320–2340`), and the ledger legs are queryable through
    `get_financial_report(category='fuel'|'fuel_expense')`
    (`registry/observe.ts#financialReportTool`, :194–303). But the resume tool
    itself surfaces neither.
- **L3 — blocked-on-fuel state is not persisted on the order.** The `FUEL_EMPTY`
  verdict is emitted at dispatch (`scheduler/index.ts:1064–1068`) but only the
  generic pausedReason string is stored; there is no `lastGateCode`/`lastGateTick`,
  so the queue rail cannot distinguish "waiting for fuel" from "waiting for
  trafficability" on the next observation.

## Fix (summary; full fix in findings-and-fixes.md)

Add a `FUEL_EMPTY`/`FUEL_RESERVE_INSUFFICIENT` branch to `autoResumeDecision`
with `enablingTool:'refuel'` and the bound machine's `fuelTankL`/`reserveL`, and
make `#resumableMachineFor` call `machineCapabilityVerdict` (or the same fuel
predicate) before reactivating. Stamp `lastGateCode`/`lastGateTick` on refused
dispatch.
