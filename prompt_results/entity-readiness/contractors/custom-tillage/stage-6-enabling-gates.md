# Stage 6 — Quality of service and enabling-tool gates

Stage verdict: **Partially functional**. The handler resolves the field strictly from persisted ids (a caller label cannot override the plans), and residue/soil effects are live; but the no-till and trafficability refusals that exist on the work-order path are absent from the contractor hire path, and no enabling-tool alert names the recovery action.

Persona: fixed seed `farmbench`, `standard`, one no-till field and one conventional field, 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Field resolved only from persisted id; no caller field label read | `src/farmbench/tools/registry/machinery.ts#hire_contractor` :898-899, :994-1000 | source-verified |
| Persisted no-till refusal on work-order path | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` :203-213 (`TILLAGE_SYSTEM_CONFLICT`, `tillageConflictReason`) | source-verified |
| Forbidden-operation table includes `till` for `no_till` and `strip_till` | `src/farmbench/engine/tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` :75-83; `#tillageSystemForbids` :98-103 | source-verified |
| Contractor hire does not call that predicate | `machinery.ts#hire_contractor` :1283-1309 and `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` :389-397 (no import of tillage-policy) | source-verified |
| `applyFieldOperationCompletion` applies residue/mulch, compaction, failed-stand clearing regardless of no-till | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` :1091-1180; `tillage-policy.ts#TILLAGE_POLICIES` :46-52 | source-verified |
| Trafficability helper exists but is not consulted by the hire | `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `machinery.ts#get_machinery_status` computes freezing :192-204 only for display | source-verified |
| Enabling-tool rejection exists for immediate `plant`/`drill`/`spray` but not `till` | `machinery.ts` :971-993 (`immediateEnabling` has no `till`) | source-verified |
| Observation has no contractor enabling-tool alert | `src/farmbench/engine/observe.ts#Observation.contractor` :1503-1513; `src/farmbench/engine/observe-views.ts` :2372-2384; `src/farmbench/engine/profit-opportunities.ts#custom_capacity` :296-301 | source-verified |
| Design intent: no-till field refuses `till`, residue/mulch credit live, observation names next tool | `lat.md/crops.md#Tillage strategy and field plans` :43-47; `lat.md/tools.md#Observations` :19-24 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor`, domain `machinery`, action `hire_contractor`, phase `M/A/E`, generated closed schema with `service|operation`, `fieldId|field_id`, `acres`, `bookOnly|book_only`, `startDay|start_day`, `rate`/`rateCentsPerAcre`, `boundaryId`, `grade`, `cancellationPct` (`input-schema-fallbacks.json#tools.hire_contractor`). The schema admits no field-label argument, so a label cannot override persisted state (CT-06 still applies for the absence of required `fieldId`). **Evidence: source-verified.**
- **Registration/availability predicate.** `machinery.ts#machineryToolEntries` order 72; `registry.ts#availableToolsForState` :498-517; `dispatcher.ts#invokeToolCore` :968-979, :1106-1135. **Evidence: source-verified.**
- **Handler.** `machinery.ts#hire_contractor.invoke` :894-1425: field lookup :994-1000, acres :1001-1009, enabling tool check :971-993, immediate till effect :1283-1309, Night bookOnly effect in `coop-system.ts#contractorBookingFieldEffect` :389-397. **Evidence: source-verified.**
- **Engine mutation.** Real residue/compaction/soil state via `crop-operations.ts#applyFieldOperationCompletion` :1091-1180; the no-till field's `tillageSystem` is read only by `tillagePolicyFor` (:1103) to scale the pass, not to refuse it. **Evidence: source-verified.**
- **Scheduler/Night caller.** Immediate path synchronous in the handler; bookOnly path at Night via `coop-system.ts#settleDueContractorBookings` :479, called from `labor-system.ts#runNightDomainPasses` :606-611. **Evidence: source-verified.**
- **Persisted state + invariants.** `field.tillageSystem` is persisted on `FieldState` (`src/farmbench/engine/state/field-state.ts#FieldState` :166); `invariants-extra.ts#assertTillageState` :1432-1445 only checks *pending* work orders, so the contractor's `complete` till order is not validated against it. **Evidence: source-verified.**
- **Observation/alert.** Only `effect: 'tilled'`/`ratePerAcre`/`fieldId` are returned by the hire (`machinery.ts :1408-1423`). `buildObservation` carries `allowExternalLabor` :1749 and a generic `custom_capacity` opportunity with `tool: 'hire_contractor'` (`profit-opportunities.ts` :296-301), but no `TILLAGE_SYSTEM_CONFLICT` or trafficability enabling-tool alert. **Evidence: source-verified.**
- **Ledger/NAV settlement.** Expense and cash post regardless of tillage policy (`machinery.ts` :1317-1329; `coop-system.ts` :480-492). **Evidence: source-verified.**
- **Exact source symbols.** `registry-work-orders.ts#createOperationWorkOrder`, `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS#tillageSystemForbids#tillageConflictReason#TILLAGE_POLICIES`, `crop-operations.ts#applyFieldOperationCompletion`, `soil.ts#isTrafficable#soilTrafficabilityReason`, `machinery.ts#hire_contractor`, `coop-system.ts#contractorBookingFieldEffect`, `invariants-extra.ts#assertTillageState`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | One live tool; no label override possible. |
| Reachable | Pass | Field plan is read from state, not caller. |
| Executed | Pass | Real completion handler called. |
| Effective | Partial | No-till and wet/frozen gates bypassed (CT-01, CT-03). |
| Observable/recoverable | Fail | No specific refusal or enabling-tool alert on this path (CT-11). |
| Settled/durable | Pass | Field state and expense persist. |
| Repeatable/economical | Not verifiable | No authorized seasonal probe. |

Findings: CT-01, CT-03, CT-06, CT-11 (see [findings-and-fixes.md](findings-and-fixes.md)).
