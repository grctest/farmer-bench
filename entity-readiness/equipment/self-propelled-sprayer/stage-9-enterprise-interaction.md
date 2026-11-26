# Stage 9 — Interaction with the enterprise it serves (crop protection, contractor fallback)

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Spray completion writes real crop-protection state (chemical consumed, `sprayApplications`, REI, plant-back, drift efficacy, bee/bloom efficacy cut, violations), and an overdue sprayer posts a `crop_protection` waste debit. Work-order binding and `buildObservation` make machine/operator state visible, and a rejected spray leaves state unmodified. `hire_contractor('spraying')` is **not** a genuine fallback: its immediate path returns `ENABLING_TOOL_REQUIRED`, and its booked path only records a `contractor_booking` with no spray field effect (F-03).

## Evidence matrix

| Gate | Evidence | Exact source symbols / lines | Class | Result |
|---|---|---|---|---|
| Exposed | `hire_contractor` (machinery, `M/A/E`, only when `externalLaborAllowed`), `spray_field` (field_work), `calibrate_equipment`, `repair_machine`, `get_observation` | `tools/registry.ts:498-517`; `tools/registry/machinery.ts:885-1427`; `tools/registry/field-work.ts:120` | source-verified | Pass |
| Reachable | Contractor capacity checked via seeded market; spraying without a window refused with enabling tool; owner-only farms can be gated by run config | `tools/registry/machinery.ts:971-993, 1192-1232`; `engine/contractor-capacity.ts#bookContractor` | source-verified | Pass |
| Executed | Spray work order binds machine/operator or queues; immediate contractor `spraying` sets only `effectNote = 'spray_applied'` with no completion handler | `tools/registry-work-orders.ts:1453-1533`; `tools/registry/machinery.ts:1281-1283` | source-verified | Fail for fallback |
| Effective | Real crop_protection state and ledger on own-machine spray; contractor spray has no field state or chemical effect | `engine/crop-operations.ts:459-861`; `tools/registry/machinery.ts:1281-1283` | source-verified | Partial |
| Observable/recoverable | `buildObservation` exposes work orders, notices, work-window spray status, `crop_protection` costs in postings; `NOT_CERTIFIED`/`MACHINE_OUT_OF_SERVICE` specific codes | `engine/observe.ts:1410-1414, 1724-1762`; `engine/observe-views.ts:2212-2236` | source-verified | Pass |
| Settled/durable | Own spray settlement posts `crop_protection`/`inventory`; contractor spray posts only `contractor_expense`/`cash` | `engine/crop-operations.ts:510-529`; `tools/registry/machinery.ts:1317-1329` | source-verified | Partial |
| Repeatable/economical | `hire_contractor` immediate legacy path accepts caller `acres`/`rateCentsPerAcre` (cash-sink), but the sprayer-relevant service path uses engine-derived rate | `tools/registry/machinery.ts:900-952, 1212-1213` | source-verified | Pass (with caveat) |

## Complete trace

- **Public tool/action + exact schema.** `hire_contractor` provider keys from fallback set: `service`, `operation`, `fieldId`/`field_id`, `acres`, `startDay`/`start_day`, `endDay`/`end_day`, `bookOnly`/`book_only`, `rateCentsPerAcre`/`rate`. `spray_field` as stage 2. `calibrate_equipment` as stage 4.
- **Registration / availability predicate.** `hire_contractor` registered at `tools/registry/machinery.ts:885-1427`; availability filtered by `!externalLaborAllowed(state)` at `tools/registry.ts:510-512`; no placeholder.
- **Handler.** `hire_contractor.invoke` (`tools/registry/machinery.ts:894-1425`): for `service: 'spraying'` with no `startDay` and not `bookOnly`, returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'spray_field'` (`:974-992`). With `startDay`/`bookOnly`, it books a `contractor_booking` scheduled item (`:1016-1191`) but applies **no** field effect. In the immediate path, `operation = 'spray'` maps to `effectNote = 'spray_applied'` only (`:1281-1283`); by contrast `harvest` and `till` call real completion handlers (`:1239-1309`). The handler posts `contractor_expense`/`cash`, creates a `WO-...-C` completed order with `machineId:'CONTRACTOR'`, and optionally charges fuel/wear against an owned machine (`:1317-1406`).
- **Engine mutation.** `applyCropWorkOrderCompletion` / `applyFieldOperationCompletion` are used for harvest/till but **not** for spray; `applySprayWorkOrder` (`engine/crop-operations.ts:867`) is not called from `hire_contractor`. Own-machine spray uses `applySprayWorkOrderCore` (`:460-861`). Overdue sprayer waste uses `engine/machinery-system.ts#applyCalibrationConsequences:620-716`.
- **Scheduler/Night caller.** Contractor spray is recorded as an already-`complete` synthetic order, so the scheduler never advances it. Own spray orders are advanced by `runScheduler` (`engine/scheduler/index.ts:369-886`), settled at completion (`:1611-1628`), and the machinery Night pass applies consequences (subject to F-01).
- **Persisted state + invariants.** Own spray writes field seams, inventory and ledger; contractor spray writes `scheduled`, `ledger`, `workOrders` with a completed `CONTRACTOR` order and reputation adjustment. Invariants hold because the synthetic order is structurally valid.
- **Observation/alert.** Work orders, notices, postings and `weather.workWindow.spray` are in `buildObservation` (`engine/observe.ts:1410-1414, 1724-1762`); no observation distinguishes "contractor spray booked but no field effect".
- **Ledger/NAV settlement.** Contractor spray cash leaves through `contractor_expense`; there is no `crop_protection` debit and no chemical consumed, so a blocked own spray cannot be made real by hiring a contractor.
- **Exact source symbols.** `tools/registry/machinery.ts#hire_contractor.invoke:894`, spray branch `:1281-1283`, enabling gate `:974-992`, booking path `:1016-1191`; `engine/crop-operations.ts#applySprayWorkOrderCore:460`, `#applySprayWorkOrder:867`; `engine/observe.ts#buildObservation:1669`; `engine/contractor-capacity.ts#bookContractor`.
- **Evidence class.** **source-verified**. No **runtime-probed** claim.

## Notes / caveats

- A blocked own spray (no applicator, no machine, uncalibrated) **fails safe**: creation/binding returns a specific code and state is unchanged; no chemical, hours, cash or inventory are consumed. Confirmed by the early-return structure in `createSprayWorkOrder` (`tools/registry-work-orders.ts:893-1173`) and `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:98-252`).
- Owner-operated farms are exempt from the certification gate (`engine/scheduler/index.ts:245-256`), so "uncertified applicator" is a hired-hand failure mode only (consistent with the documented design).
- The contractor "spraying" fallback gap is a demand-side finding: the tool is exposed and settles cash, but it does not produce the crop-protection effect the enterprise needs.
