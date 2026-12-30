# 2. Work enabled and compatibility

## Scope

A `till` work order must bind the cultivator, a tractor of at least 150 hp, an
operator and an eligible field. Verify `checkMachineConfigure` enforces the
horsepower floor with a specific rejection for an underpowered tractor, that
`machineryToolEntries` exposes the attachment and that attach/switch time
(0.5 h) is charged. Check there is no second shadow registration for `till`
and that the 4.6 m implement cannot work unattached or on a field that forbids
tillage.

## Verdict

**Fully functional** — binding, power floor, attachment requirement, switch
time and no-till refusal are all live and non-destructive.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Propose `till` order | `start_work_order {operation:"till", fieldId, acres, depthCm?, passes?, attachmentId?}`; schemaWithExtraArgs admits `depthCm` 0.1–20, `passes` 1–3, snake_case aliases | domain `scheduler`, phase `M/A/E`; single registration in `TOOL_REGISTRY` | `createOperationWorkOrder` → `planTillEffect` validates depth (0 < d ≤ 20) and integer passes (1–3) and, when both omit, leaves `effectData` undefined | `workOrders[]` entry with `status: 'proposed'`; no field, cash or soil mutation | refusal `VALIDATION_ERROR` on `depthCm`/`passes`; order count unchanged | none | `src/farmbench/tools/registry/scheduler.ts:347-392`; `src/farmbench/tools/registry-work-orders.ts:424-465` | `source-verified` |
| No-till refusal | same `start_work_order` | tillage policy `tillagePolicyFor(field)` | `tillageSystemForbids(field, 'till')` → `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem` and reason; no order appended | no mutation | notice code maps to `enablingTool: 'set_tillage_system'` | none | `src/farmbench/tools/registry-work-orders.ts:991-1001`; `src/farmbench/engine/tillage-policy.ts`; `src/farmbench/engine/observe-alerts.ts:5573` | `source-verified` |
| Power floor at configure | `configure_machine {machineId, attachmentId, operation?, switchTravelKmh?}` | domain `machinery`, phase `M/A/E`; visible | `checkMachineConfigure({powerHp, requiredPowerHp, implementCapabilities, operation, nextAttachmentId})` compares `powerHp < requiredPowerHp` and returns `IMPLEMENT_INCOMPATIBLE` with reason `"implement needs 150 hp but the power unit offers 75 hp"` | refusal returns input state unchanged (no switch hours, no stamps) | response carries the reason string and engine `IMPLEMENT_INCOMPATIBLE` | none | `src/farmbench/engine/machinery.ts:894-960`; `src/farmbench/tools/registry/machinery-configure.ts:148+` | `source-verified`; committed test FC-01 |
| Power floor at activation | `activate_work_order {id, machineId, attachmentId?, operatorId, headerId?}` | domain `scheduler`, phase `M/A/E` | `resolveMachineBinding` → shared `machineCapabilityVerdict`: `required_power_hp` 150 vs `power_hp` 75, and attachment capability must include `till` → `IMPLEMENT_INCOMPATIBLE`; a lone cultivator or a bare 150 hp tractor (no mounted `till` implement) is also refused | activation refused before any `workOrders[]`, field or cash mutation | same `IMPLEMENT_INCOMPATIBLE` code, `enablingTool: 'configure_machine'` | none | `src/farmbench/engine/scheduler/machine-capability.ts:143-720`; `src/farmbench/tools/registry-work-order-activation.ts:223+` | `source-verified`; committed test FC-01 |
| Eligible field | `activate_work_order` (fieldId from order) | order's `fieldId` must exist in `state.fields` | field not trafficable → pause path (`WORK_ORDER_PAUSED`), unknown field → refund/cancel path; implementation-dependent | `workOrders[].status` unchanged on refusal | `reason` names the field problem, `enablingTool: 'manage_work_windows'` / `'advance_one_day'` | none | `src/farmbench/engine/scheduler/index.ts:978-1010` | `source-verified` |
| Exact binding | `activate_work_order` | as above | `activateOperationWorkOrder` stamps `machineId` (tractor), `powerUnitId` (tractor), `configuredAttachmentId` (cultivator), `operatorId` | `workOrders[].powerUnitId === row_crop_tractor_150`, `configuredAttachmentId === field_cultivator_15ft` | activation response echoes the binding | none | `src/farmbench/engine/scheduler/work-orders.ts`; `src/farmbench/engine/scheduler/machine-capability.ts:143-720` | `source-verified`; committed test FC-14 |
| Attachment switch hours | `configure_machine` | active order must exist for accrual | when a live (active/reserved) order exists, stamps `switchHoursPending` += `switchHours` (0.5 h) and `switchKm`; preview mode changes no order | order carries `switchHoursPending: 0.5`; scheduler debits pending switch hours before productive work (`scheduler/index.ts:1107-1124`) | response returns `switchHours` and `switchKm` | switch hours consume productive time, therefore operator hours and fuel | `src/farmbench/tools/registry/machinery-configure.ts:760-800`; `src/farmbench/engine/scheduler/index.ts:1107-1124`; `ATTACH_SWITCH_HOURS` in `src/farmbench/engine/machinery.ts` | `source-verified`; committed test FC-12 |
| No shadow registration | registry | `providerVisibleTools` / `TOOL_REGISTRY` | `rg` finds one `start_work_order` and one `activate_work_order`; `till` is a service accepted by `hire_contractor` (a contractor path, not a second machine registry entry) | n/a | n/a | n/a | `src/farmbench/tools/registry.ts:1006-1240` | `source-verified` |

## Trace

1. `start_work_order { operation: 'till', fieldId, acres, depthCm, passes }`
   passes `planTillEffect` (`depthCm` in `(0, 20]`, integer `passes` 1–3),
   the no-till check (`tillageSystemForbids`) and the horizon check before
   appending a proposed order. The 4.6 m width comes from the catalog row
   (`working_width_m`), and any caller `implementWidthM` is ignored and
   echoed in `ignoredArgs` (committed test FC-05).
2. `configure_machine { machineId: tractor, attachmentId: cultivator }`
   validates the 150 hp floor and the `till` capability, records the 0.5 h
   changeover on a live order, and is a pure preview when no order exists.
3. `activate_work_order { id, machineId, attachmentId, operatorId }` runs
   the shared capability gate (power floor, implement capability, mounted
   implement, nicked `grounded`/service/cold-start/fuel gates), the operator
   gates (owner wellbeing / hired fatigue / certification) and stamps
   `powerUnitId` + `configuredAttachmentId`.
4. A bare tractor, a lone cultivator or a 75 hp tractor is refused with
   `IMPLEMENT_INCOMPATIBLE` and no state change. The reason string names
   "150 hp" so the agent can pick the correct power unit.
5. The scheduler debits any `switchHoursPending` before productive hours,
   splitting the 0.5 h switch from the field work.

## Gaps

None for this stage.

## Evidence classes

- `source-verified`: tool definitions, capability gate, no-till policy, switch
  hours, single registration.
- `committed-artifact`: FC-01, FC-05, FC-12, FC-14 in
  `tests/unit/entity-readiness/equipment-field-cultivator-15ft.test.ts`.
- `runtime-probed`: none.

