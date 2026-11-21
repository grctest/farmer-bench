# Stage 4 — Delivery

**Question:** when scheduled contractor work is performed, does the world actually change and do the costs (fuel, wear, labour) settle?

## Intended behavior (design docs)

- `lat.md/scheduler.md#Work orders` makes work orders "the single mutation path for field and livestock operations"; `#Scheduling loop` says `createSchedulerSystem` "posts fuel and wear ledger costs."
- `lat.md/machinery-labor.md#Machinery wear` and `#Fuel and logistics` describe hours, condition, `machineFuelBurnL`, `applyMachineWear` and fuel postings. `lat.md/scheduler.md#Crew capacity caveat` says crop-work tools bind a runnable machine/operator or queue the work, and that repairing a machine auto-resumes paused orders.
- `lat.md/tool-catalog.md#Machinery and labor` exposes `get_action_capacity` for capacity.

## What works now

- **Tillage via contractor mutates the field.** The immediate path builds a synthetic `till` order and calls `applyFieldOperationCompletion` (`src/farmbench/tools/registry/machinery.ts`:1042-1068); the result reported `effect: 'tilled'`. Harvest on a mature crop calls `applyCropWorkOrderCompletion` and mints an inventory lot through the real harvest path (`machinery.ts`:998-1039).
- **The posting is balanced and settled.** Seed 1: the till job produced exactly one `contractor_expense` line of 10,360c and cash fell by 10,360c. No unbalanced posting or harness fault.
- **`get_action_capacity` is live** and now state-derived (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`:49): seed 1 reported crew=2, machines=10, 1 schedulable crew slot, 0 queued orders.

## What is broken or missing now

1. **No fuel or wear posting for contractor-performed work (F8, still open).** The immediate path posts only `contractor_expense`/`cash` (`machinery.ts`:1076-1088). Synthetic work orders are created directly as `status:'complete'` (`machinery.ts`:1015, 1056, 1100) and never enter the scheduler, so the scheduler's fuel/wear posting (`lat.md/scheduler.md#Scheduling loop`) does not run. Probe: after a 40-acre till hire, `get_financial_report` contained only `contractor_expense` (10,360c) and `get_machinery_status` engine hours/condition were unchanged (3200 / 65 before and after).
2. **Machine hours and condition are not consumed by the revenue-generating action (F8, still open).** A service operator can run many custom jobs with no accumulated hours, so `MACHINE_SERVICE_INTERVAL_HOURS` never triggers and wear-driven repair need never arises. Maintenance becomes bookkeeping rather than an operational constraint.
3. **`get_action_capacity` does not report contractor crew-days or custom-job deadlines (F5, still open).** Its data (`src/farmbench/tools/registry/scheduler.ts`:151-165) has crew/machine/truck slots and work orders only. Booking deadlines are visible only through `buildObservation.deadlines` within three days (`src/farmbench/engine/observe.ts`:719-722).
4. **Quality/timeliness of the delivered custom job is not modelled (F4/F11, still open).** No code path changes the payout based on a completed job's quality or lateness; lateness only produces a standing hit (see [stage-5-revenue.md](stage-5-revenue.md)). The prompt's "quality/timeliness effects" have no service-side implementation, and `customWorkMarginCents` (`src/farmbench/engine/ancillary-income.ts#customWorkMarginCents`:119) is never called by a tool (N3).
5. **`spraying` via contractor is a label-only success (F11, still open).** `machinery.ts`:1041 sets `effectNote = 'spray_applied'` with no field effect and no spray-ticket/label check, unlike the normal spray work-order path in `lat.md/compliance-trade.md#Application label checks`.

## Exact fixes

- Route contractor orders through the normal scheduler settlement entry point, or explicitly call `applyMachineWear`, `machineFuelBurnL` and the same `postLedgerEntry` pattern the scheduler uses inside `hire_contractor`, with the contractor machine id mapped to a real agent-owned machine (F8).
- Add contractor crew-days and open custom-job deadlines to `get_action_capacity` / `buildObservation` (F5).
- Reject `spraying`/`plant`/`drill` in immediate-use mode unless the corresponding work-order settlement and label gate run; otherwise mark the result `partial`/notice-only honestly (F11).
- Wire job quality/timeliness into the ancillary payout via `customWorkMarginCents` and `customWorkLateLiabilityCents` (F4/N3).
