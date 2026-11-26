# Stage 8 — Interaction with fields, herds, machines and staff

Stage 8 asks whether the booking consumes a real `fieldId` and M/A/E phase, whether settlement changes only that field's stand and inventory, whether a compatible header/machine state is honoured, and whether crew-days substitute for owned labour without double-counting. Verdict: **partially functional** — field scoping and stand mutation are correct on the immediate path, but the handler charges owned-machine wear and fuel for a `CONTRACTOR`-labelled job, and caller-supplied `acres` can price less area than the whole-field harvest actually applies (CCH-10, CCH-05). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `fieldId` aliases normalized at invoke boundary |
| Reachable | Pass | Field resolved from `state.fields`, energy sites refused |
| Executed | Pass | Immediate mature hire reaches field mutation |
| Effective | Partial | Field/stand scoped correctly; owned machine charged spuriously |
| Observable + recoverable | Pass | Unknown-field and field-energy-site rejection codes specific |
| Settled + durable | Pass | Inventory/stand/ledger survive ticks |
| Repeatable + economical | Partial | Acres/price mismatch distorts per-field economics |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Booking consumes real `fieldId` | `machinery.ts:898-899`, `:994-997` | source-verified | pass |
| E2 | M/A/E phase required | `machinery.ts:891`; `registry.ts#isToolAvailableInPhase` | source-verified | pass |
| E3 | Settlement changes only the booked field's stand | `crop-completion.ts:1443-1450` (`fieldIndex` by `order.fieldId`); `:774-786` removes that stand | source-verified | pass |
| E4 | Inventory lot created for that field's crop | `crop-completion.ts:1152-1163`, `:1348` | source-verified | pass |
| E5 | Header/setting math applied from state, no caller label | `crop-completion.ts:995-1002`, `:1161` | source-verified | pass |
| E6 | Work order labelled `CONTRACTOR` for machine and operator | `machinery.ts:1251-1252`, `:1375-1376` | source-verified | pass |
| E7 | Owned machine wear/fuel charged anyway | `machinery.ts:1330-1368` | source-verified | fail (CCH-10) |
| E8 | Caller acres can differ from harvested field acres | `machinery.ts:1002-1009`, `:1213`, `:1250`; `crop-completion.ts:1370-1372` | source-verified | fail (CCH-05) |
| E9 | Nearby herds/hives/fields not damaged by a harvest booking | handler mutations limited to one field, inventory, ledger, workOrders, reputation, machinery (`:1391-1406`) | source-verified | pass |
| E10 | Crew-days distinct from owned operator capacity | work order `operatorId: 'CONTRACTOR'`; fatigue loop skips `CONTRACTOR` (`labor-system.ts:635-646`) | source-verified | pass |
| E11 | Future booking uses `supplierId: fieldId` | `machinery.ts:1158`; `coop-system.ts:328-331` resolves field by `supplierId` | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` with `fieldId`/`field_id`, optional `acres`, `service: 'combine_harvest'`; aliases mirrored by `registry-types.ts#normalizeToolArgKeys:276-309`.
- **Registration / availability predicate.** `machinery.ts:886-893`; `registry.ts#availableToolsForState:498-516`; dispatcher phase gate and `EXTERNAL_LABOR_GATED_TOOLS` check (`dispatcher.ts:966-979`).
- **Handler.** Field lookup and guards (`machinery.ts:994-1009`); synthetic harvest order (`:1246-1270`); post-harvest charge and owned-machine pass (`:1317-1406`).
- **Engine mutation.** `applyCropWorkOrderCompletion` clears only the booked field's stand and appends one inventory lot plus a `harvestLog` row (`crop-completion.ts:774-786`, `:1152`, `:1348`, `:1364-1374`); work order appended with `machineId/operatorId: 'CONTRACTOR'` (`machinery.ts:1370-1401`); owned machine worn and fuel posted (`:1342-1368`).
- **Scheduler / Night caller.** No scheduler binding for the immediate synthetic order (it is created `status: 'complete'`). The fatigue pass explicitly skips `operatorId === 'CONTRACTOR'` (`labor-system.ts:639-642`). Future bookings use Night (`coop-system.ts:402-514`).
- **Persisted state + invariants.** `assertCropStands`, `assertWorkOrders`, `assertUniqueIds` in `invariants.ts:127-129`, `:789`; inventory lot ids unique (`:807-809`); work-order operation/effectData consistency checked (`:468-484`).
- **Observation / alert.** `$field` stand stage visible in field observations; `UNKNOWN_FIELD`, `FIELD_IS_ENERGY_SITE`, `CAPACITY_EXCEEDED` rejections are specific (`machinery.ts:996`, `:999`, `:1006`).
- **Ledger / NAV settlement.** `contractor_expense`/cash once (`machinery.ts:1317-1328`), extra `fuel`/cash if an owned machine exists (`:1355-1367`); NAV aggregates cash and inventory in `scoring.ts#computeNav:635-640`.
- **Exact source symbols.** `tools/registry/machinery.ts#hire_contractor`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/scheduler/work-orders.ts#boundMachineIds`; `engine/labor-system.ts#createLaborSystem`; `engine/state/invariants.ts#assertUniqueIds#assertWorkOrders#assertCropStands`.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/crop-operations.md:37-45`, `lat.md/machinery-labor.md:7-11`, `lat.md/scheduler.md:31-35`. Runtime behavior **not re-probed**.

## Findings

CCH-10 (Medium), CCH-05 (High). Fixes and regression scenarios are in `findings-and-fixes.md`.
