# Stage 4 — Delivery

This stage covers actually performing sold work on fields: scheduled work orders, fuel/wear ledger postings, `get_action_capacity`, and quality/timeliness effects. Intent is in `lat.md/scheduler.md#Scheduling loop` and `#Capacity`, `lat.md/machinery-labor.md#Machinery wear` and `#Fuel and logistics`, and `lat.md/crop-operations.md#Operation handlers`.

## Intended behavior

- Field work should be executed by the capacity-bounded scheduler, which posts fuel and wear and gates completion on equipment, certification and daylight (`lat.md/scheduler.md#Scheduling loop`:31-35).
- Contractor-performed jobs should still consume machine hours and post fuel/wear rather than being free-floating notices (`lat.md/machinery-labor.md#Machinery wear`).

## What works now

- **Contractor work now posts real fuel and wear.** A seed-1 immediate `hire_contractor(service:'till', fieldId:'F-001', acres:40)` returned `{costCents:10360, effect:'tilled', fuelCents:4800, wearHours:8, machineId:'utility_tractor_75'}`; engine hours moved 3200 → 3208 and condition 65 → 64.6, and the ledger gained `fuel`/`cash` and `contractor_expense`/`cash` postings (`src/farmbench/tools/registry/machinery.ts#hire_contractor`:1230-1281). This closes v1/v2 F8.
- **Field effects are real where the work is modeled.** A `till` hire calls `applyFieldOperationCompletion` with a synthetic till order (machinery.ts:1196-1222), so residue, compaction relief, plough flag and failed-stand clearing settle. A `combine_harvest` hire on a mature stand calls `applyCropWorkOrderCompletion` (`:1152-1193`) and mints/grades a real harvest lot. `effect` in the result distinguishes `tilled`/`harvested`/`spray_applied`/`planted_recorded`.
- **Notice-only services are now rejected instead of silently charged.** Immediate `spraying` and `plant` hires returned `ENABLING_TOOL_REQUIRED` with `enablingTool:'spray_field'`/`'plant_field'` (machinery.ts:887-905); probe confirmed for both. The agent must book a window and call the enabling work-order tool, which actually settles the field effect and applies the spray label gate (`lat.md/compliance-trade.md#Application label checks`). This closes v1/v2 F11.
- **`get_action_capacity` reflects real resources.** Probe: morning returned 6 window hours, 1.36 overhead reserve, 5.66 available crew hours, 1 crew (1 effective), 10 machines, 1 truck (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`:55). `lat.md/scheduler.md#Crew capacity caveat` says buying/ hiring raises binding capacity, which the state-derived computation honors.
- Booked future work appears as a payable in `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts`:47) and in the observation `contractor.bookings` block (`observe.ts`:1124-1129), so scheduled delivery is visible to the agent.

## What is broken or missing now

- **`spraying` still has no immediate effect even when booked.** Booked-window spray work must go through `spray_field`; the contractor tool itself only returns `spray_applied` once a `startDay`/`bookOnly` window exists (machinery.ts:1194-1195). That is now an enabling-tool requirement rather than a silent charge, but it means the sell-side service "spray a neighbour's field" is delivered by the agent's own `spray_field` work order, not by the contractor booking path.
- **Wear/fuel are charged against an arbitrary agent machine.** The tool picks the *first* serviceable machine (`machinery.ts`:1243-1250) and applies `applyMachineWear` there, regardless of which machine actually matches the service. Condition/fuel postings are real but not physically attributed; a dedicated contractor machine or an agent-chosen `machineId` would be more honest (medium residual).
- **Timeliness has no delivery-side settlement for the sell-side job.** `customWorkLateLiabilityCents` is charged in the revenue tool (stage 5), but there is no work-order deadline the scheduler enforces for a job sold to a neighbour — the "late" flag is a caller argument, not derived from when field work actually completed. Quality/timeliness of a custom job is therefore self-reported on the revenue side.
- **`share_equipment` builds standing but posts no fuel/wear** for the machine lent; it only credits `custom_work` and adds standing (community.ts:307-318). That is acceptable for a simple equipment loan but means "lend a machine" is not a delivery-costed job.

## Exact fixes

1. Let `hire_contractor` accept an explicit `machineId` for wear/fuel attribution, or map each `ContractorService` to a machine capability class instead of picking the first serviceable machine (machinery.ts:1243-1250).
2. Tie `daysLate` on `record_ancillary_income` to a real work-order deadline: derive it from the accepted offer's due date and the completion tick of the enabling work order, rather than a caller integer (ties to stage 3 F2/F9).
3. Add a short note to `get_action_capacity`/observation clarifying that contractor hires are capacity-checked through the contractor pool, not through the farm's own crew slots (the two capacity models are separate).
