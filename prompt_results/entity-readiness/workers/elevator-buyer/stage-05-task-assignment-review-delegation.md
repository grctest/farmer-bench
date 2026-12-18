# Stage 5 — Task assignment, review and delegation

**Gate:** a sale or haul booking validates lot, slot and counterparty before mutating inventory and cash; `ORG_OWNER_ID` governs who may commit the farm; a rejected delivery rolls back without minting cash or losing the lot; alias keys normalize; no caller-supplied price or grade overrides `buildSettlementTicket`.

**Assessment: Functional.**

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Haul validates lot/slot/counterparty | `haul_load.invoke` checks field, lot unit `bu`, bushel availability, haul/crop-share reservations, same-day booking, freight cash, machine gate, then creates and activates a work order (`logistics.ts:952–1230`) | source-verified |
| Sale validates before mutation | `settle_elevator.invoke` replay → lot → `assertLotSaleable` → lien → `NOT_AT_ELEVATOR` → graded hold → standing → price → deferred queue → ticket → reconciliation, all before cash/inventory commit (`:1412–2027`) | source-verified |
| `ORG_OWNER_ID` governs commit | `delegation.ts` keys review/authority to `ORG_OWNER_ID`; `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`:41`) refines review override; `registry/delegation.ts#delegationToolEntries` orders 112–120.5 | source-verified |
| Rollback on rejection | every gate failure returns the pre-call `state` (e.g. logistics.ts:1477, 1485, 1508, 1537, 1561, 1621, 2014); activation failure returns `state: result.state` with the booking unconsumed (`:1216–1227`) | source-verified |
| Alias normalization | `normalizeToolArgKeys` mirrors snake_case↔camelCase (`registry-types.ts`); `resolveToolName`/`TOOL_NAME_ALIASES` (`registry.ts:936–945`); `stringArgAny(input,'lotId','lot_id','ticketId')` | source-verified |
| No caller price/grade override | `settle_elevator` ignores `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` (echoed in `ignoredArgs`:2108–2113); `buildSettlementTicket` takes only state-derived line values and rejects double reputation application (elevator.ts:969–976) | source-verified |

## Complete trace

- **Public tool/action + schema:** `haul_load` (`M/A/E`; aliases `lotId/lot_id`, `bushels/qty/quantity`, `dest/destination`, `machineId/machine_id`, `operatorId/operator/operator_id`), `schedule_delivery`, `settle_elevator`, `activate_work_order` (scheduler group), `assign_report`/`verify_task` (delegation domain).
- **Registration / availability predicate:** haul/setsale phase `M/A/E`; `activate_work_order` phase per scheduler group; delegation tools gated by `availableToolsForState` and org state.
- **Handler:** `createOperationWorkOrder` builds a `haul_grain` work order; `activateOperationWorkOrder` re-derives `capacityResources` from state and checks machine/operator capability; dispatch validation normalizes aliases before validation (`dispatcher.ts:1361–1362`).
- **Engine mutation:** `state.scheduled` booking consumed only after work-order creation succeeds; `state.workOrders` gets a proposed/queued/runnable haul; cash freight posts once at activation; `applyHaulWorkOrder` moves grain into `storageStructureId: 'elevator'` at completion and posts handling once.
- **Scheduler/Night caller:** `applyHaulWorkOrder` is called from `crop-completion.ts:1800` and `crop-operations.ts:1616` work-order completion paths, guarded by `hasHaulReceipt` (`crop-haul.ts:95`).
- **Persisted state & invariants:** `L-<order>-ELEV` receipt lot id is the idempotency key; `state.elevator.settlements` keyed by `elevatorSettlementTicketId`; `assertStateInvariants` rejects duplicate ticket ids.
- **Observation/alert:** `observe-alerts.ts#haulWorkOrderAlerts` (`:2979–2995`) surfaces proposed/queued hauls with `activate_work_order` then `settle_elevator`; purchase/authority hints in `get_org_chart`.
- **Ledger/NAV settlement:** freight debit `marketing`/credit `cash` (`logistics.ts:1230–1246`); handling debit `storage`/credit `cash` (`crop-haul.ts:556–564`); sale proceeds via `sellSpotLot`.
- **Exact source symbols:** `haul_load`, `scheduleHaulBooking`, `createOperationWorkOrder`, `activateOperationWorkOrder`, `applyHaulWorkOrder`, `hasHaulReceipt`, `ORG_OWNER_ID`, `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `normalizeToolArgKeys`.

## Verdict

Lot/slot/counterparty validation, owner authority, rollback, alias normalization and caller-price rejection are all live. No finding at this stage. (The negotiated-sale gate bypass is tracked at stage 2/7 as ELEV-H1.)
