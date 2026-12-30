# 08 — Interaction with fields, herds, machines and staff

**Stage verdict: Fully functional** for isolation and substitution; a note on trafficability and no-till scope is recorded.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Consumes a real field and M/A/E phase | `fieldId` must resolve in `state.fields`; phase enforced; no synthetic field ids | source-verified |
| Effect changes only the named field | `contractorTileInstallEffect` maps `candidate.id === fieldId` only; no herd/machine/worker writes | source-verified |
| No owned machine wear/fuel | Immediate tiling posts `fuelCents: 0`, `wearHours: 0`, `machineId: null`; contractor order has `machineId: null`/`operatorId: null`; no `applyMachineWear`/fuel call | source-verified |
| No labour double-count | Contractor job creates no scheduler dispatch, no worker hours, no payroll; crew-days are counted only in the contractor pool marker; work order is already `complete` and terminal | source-verified |
| Substitute for unavailable owned kit | A farm with no tillage implement still completes the hire because the contractor path never binds a machine; `contractorAvailableCrewDays` is the only capacity gate | source-verified |
| Distinct from `till` custom hire | `tiling` uses `installTile`; `till` uses `applyFieldOperationCompletion` (residue/compaction/plough flag); `CONTRACTOR_SERVICE_IDS` has both; `CONTRACTOR_SERVICE_FOR_OPERATION.till = 'till'` (not tiling); `hire_contractor` maps `opMap.tiling = 'till'` only for the recorded work-order marker | source-verified |
| Distinct from `combine_harvest` / `plant` / `drill` | Separate service ids and branches; `plant`/`drill` immediate is refused with `ENABLING_TOOL_REQUIRED`; harvest has maturity/zones/header gates | source-verified |
| No-till conservation rules | Only `service === 'till'` calls `tillageSystemForbids`; tiling is not treated as a tillage pass (consistent with subsurface installation) | source-verified |
| Neighbouring fields/herds | No changes to other fields or any herd; only the named field's drainage record is touched | source-verified |
| Field-level invariants | `assertDrainageState` validates tile design, fractions and condition; `assertScheduledItems` checks booking field exists and whole-field acres | source-verified |
| Trafficability gate relevance | Tiling itself has no `isTrafficable` gate (F-12); `till` does | source-verified |

## End-to-end trace

- **Tool/action + schema:** `hire_contractor { service: 'tiling', field_id, acres? }`; `acres` is bounded by `field.acres` and then coerced to whole-field acres.
- **Registration/availability:** `machinery` domain, phase `M/A/E`, `available = externalLaborAllowed`.
- **Handler:** `hireContractorToolEntry.invoke`; `service === 'tiling'` branch; booking path; settlement path.
- **Engine mutation:** `contractorTileInstallEffect` → `installTile` on one field; no `state.machinery` or `state.labour` writes; work order appended with `machineId: null`, `operatorId: null`.
- **Scheduler/Night caller:** not applicable to the completed marker; booking settlement only.
- **Persisted state and invariants:** `fields[i].drainage`, `scheduled[]`/`workOrders[]`; no worker pay/fatigue/hour mutation; `assertStateInvariants` covers both.
- **Observation/alert:** `observation.fields[]` carries drainage state; `observation.contractor.bookings[]` carries the field id; farm-level `contractorScore`.
- **Ledger/NAV:** no machine/fuel/labour posting; only the contractor charge (`structures`) and cash. `fuel` and `contractor_expense` balances unchanged by a tiling hire.
- **Exact symbols:** `hireContractorToolEntry.invoke`, `contractorTileInstallEffect`, `till_soil`/`applyFieldOperationCompletion`, `tillageSystemForbids`, `contractorServiceEnablingTool`, `contractorBookingWorkOrder`, `assertDrainageState`.

## Notes

- The contractor order is recorded with `operation: 'till'` despite not being a tillage pass. Its `effectData` is absent, so it carries no tillage seedbank/residue effect; a future consumer that inspects `operation === 'till'` without checking `effectData` could misread the history.
- `hire_contractor` does not gate tiling on an active crop stand; tiling a standing crop is allowed by the engine.
