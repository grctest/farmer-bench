# Stage 8 — Interaction with fields, herds, machines and staff

Stage verdict: **Partially functional**. The hire targets exactly one real field and does not double-count crew fatigue; the owned-machine wear/fuel side effect and the `tiling`→`till` conflation break the intended separation, and conservation rules are skipped on the hire path.

Persona: fixed seed `farmbench`, `standard`, two fields, no hired workers, serviceable owned machine, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Booking consumes a real persisted fieldId; energy sites refused | `src/farmbench/tools/registry/machinery.ts#hire_contractor` :898-899, :994-1000 | source-verified |
| Field effect targets only the named field | `machinery.ts` :1287-1308; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1045-1050, :1162-1180 | source-verified |
| Synthetic till order uses `machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'` | `machinery.ts` :1292-1293, :1375-1376; `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` :301-302 | source-verified |
| Contractor orders excluded from crew fatigue accounting | `src/farmbench/engine/labor-system.ts#createLaborSystem` :635-647 (`order.operatorId !== 'CONTRACTOR'` :641) | source-verified |
| Optional owned-machine wear and fuel charged anyway | `machinery.ts` :1330-1368 (`applyMachineWear` :1344, fuel posting :1355-1367) | source-verified |
| `tiling` drainage maps to `till` operation with real tillage effect | `machinery.ts` opMap :1224-1235; `coop-system.ts#contractorBookingWorkOrder` :287-295 | source-verified |
| `plant`/`drill` map to `plant`, `trucking`/`hauling` to `haul` | `machinery.ts` :1224-1235; `coop-system.ts` :289-295 | source-verified |
| Conservation/no-till rules respected on work orders but not on hire | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` :203-213 vs `machinery.ts` :1283-1309 | source-verified |
| Herd/animal state untouched by a till hire | `machinery.ts#hire_contractor` :1237-1424 (no herd mutation); `crop-operations.ts#applyFieldOperationCompletion` :1091-1180 | source-verified |
| Design intent: field-only effect, crew-day substitution, distinct services | `lat.md/crops.md#Tillage strategy and field plans` :43-47; `lat.md/scheduler.md#Capacity` :25-29; `lat.md/tool-catalog.md#Machinery and labor` :31-35 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor`, domain `machinery`, action `hire_contractor`, phase `M/A/E`, schema keys `service|operation`, `fieldId|field_id`, `acres`, `bookOnly|book_only`, `startDay|start_day`, `rate`/`rateCentsPerAcre`, `boundaryId`, `grade`, `cancellationPct` (`input-schema-fallbacks.json#tools.hire_contractor`). **Evidence: source-verified.**
- **Registration/availability predicate.** One entry `machinery.ts#machineryToolEntries` order 72; field resolved from state, external-labour predicate at `registry.ts#availableToolsForState` :510-512. **Evidence: source-verified.**
- **Handler.** `machinery.ts#hire_contractor.invoke` :894-1425; field lookup :994-1000; opMap :1224-1235; synthetic till order :1287-1307; owned-machine wear/fuel :1330-1368; appended completed order :1369-1390. **Evidence: source-verified.**
- **Engine mutation.** Only `state.fields[fieldIndex]` is written by `applyFieldOperationCompletion` (`crop-operations.ts` :1045-1050, :1162-1180); no herd or other-field keys are touched. `state.machinery.machines` may be worn (:1344-1350) and `state.workOrders` appended (:1401). Night variant in `coop-system.ts#contractorBookingFieldEffect` :328-397 similarly resolves one field by `item.supplierId`. **Evidence: source-verified.**
- **Scheduler/Night caller.** Immediate synchronous; bookOnly at Night via `labor-system.ts#runNightDomainPasses` :606-611. The main scheduler `src/farmbench/engine/scheduler/index.ts#runScheduler` never sees the contractor order because it is created `complete`, so it consumes no crew slots and no `machineId` binding. **Evidence: source-verified.**
- **Persisted state + invariants.** `invariants.ts#assertWorkOrders` :443-479 and bound-id checks :842-843 ignore `complete` orders; `invariants-extra.ts#assertTillageState` :1432-1445 likewise. **Evidence: source-verified.**
- **Observation/alert.** Result `fieldId`, `effect`, `machineId`, `fuelCents`, `wearHours` (`machinery.ts` :1408-1423); `buildObservation` work-order ids and contractor bookings (`observe.ts` :1713, :1760). **Evidence: source-verified.**
- **Ledger/NAV settlement.** One contractor expense plus optional fuel posting (`machinery.ts` :1317-1368). **Evidence: source-verified.**
- **Exact source symbols.** `machinery.ts#hire_contractor#applyMachineWear`, `crop-operations.ts#applyFieldOperationCompletion`, `coop-system.ts#contractorBookingWorkOrder#contractorBookingFieldEffect`, `labor-system.ts#createLaborSystem`, `registry-work-orders.ts#createOperationWorkOrder`, `scheduler/index.ts#runScheduler`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Field-scoped tool live. |
| Reachable | Pass | Real field id required; no hidden machine prerequisite. |
| Executed | Pass | Completion handler invoked. |
| Effective | Partial | Single-field effect real; conservation gates skipped (CT-01) and `tiling` conflated (CT-04). |
| Observable/recoverable | Pass | Result names field, machine, fuel and wear. |
| Settled/durable | Pass | Field state and ledger persist. |
| Repeatable/economical | Not verifiable | No authorized probe. |

Findings: CT-01, CT-04, CT-17 (see [findings-and-fixes.md](findings-and-fixes.md)).
