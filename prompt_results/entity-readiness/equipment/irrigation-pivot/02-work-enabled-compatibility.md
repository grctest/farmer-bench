# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Partially functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine`, `irrigate_field`, `winterise_irrigation`, `inspect_pivot` each registered once |
| Reachable | PARTIAL | binding requires delivered, non-grounded, in-service pivot; field binding is optional until configured (PV-05) |
| Executed | PASS | schema validation + capabilities gate + WRONG_FIELD gate route to work orders |
| Effective | PASS | `irrigate_run` work order with `irrigate_field` effect reaches `applyIrrigateCompletion` and changes field soil water |
| Observable and recoverable | PASS | `installedFieldId`, rating, capabilities in status; `WRONG_FIELD` names `configure_machine` |
| Settled and durable | PASS | work-order state and field water persist through `runTick`/invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed bind/irrigate cycle executed |

## Complete trace

- **Public tool/action and schema.** `configure_machine` (`machinery`), `irrigate_field` (`field_work`, args `fieldId`/`field_id`, `mm`/`depthMm`/`depth_mm`, `machine_id`, `operator`, `zoneId`/`zones[]`), `winterise_irrigation` (`field_work`, `fieldId`, optional `machineId`, `operatorId`), `inspect_pivot` (`field_work`, `fieldId`, optional `uniformityPct`, `service`). Aliases in `tools/registry.ts#TOOL_ARG_ALIASES`; typed schema via `schemaWithExtraArgs`.
- **Registration/availability.** Each name appears once. All are phase `M/A/E` (inspect_pivot phase `*`). No special `available` predicate; `availableToolsForState` admits them by phase/domain.
- **Handler.** `configure_machine` validates `fieldId` exists, bounds `applicationRateMmPerHour` to 0–100, resolves attachment/header through `resolveFleetBinding`, calls `src/farmbench/engine/machinery.ts#checkMachineConfigure` (power/rating, capability, header mount, loader overload) and stamps `machine.installedFieldId`/`applicationRateMmPerHour`. `createIrrigateWorkOrder` builds an `irrigate_run` order with effect `{kind:'irrigate_field', mm, uniformityPct?, growthStage?}` and `requireRunnable:true`; `assertIrrigationOrderGates` checks failed well/pump, water right, saturation, wilting point, setbacks and persists lazily-created water.
- **Engine mutation.** `machineCapabilityVerdict` refuses when the bound machine lacks `irrigate_run`/`winterise_irrigation` (catalog row authoritative, never caller label) and returns `WRONG_FIELD` when `installedFieldId !== order.fieldId`. `applyIrrigateCompletion` writes `IrrigationEventState`, soil water, rights `usedMl`, energy cost; `applyWinteriseCompletion` stamps `field.winterisedYearIndex`.
- **Scheduler/Night caller.** `createSchedulerSystem`/`activateOperationWorkOrder` binds chargeable orders; `runTick` → machinery-system wear/fuel pass → `crop-completion.ts#applyFieldOperationCompletion` (~1769) → `applyIrrigateCompletion`. `infrastructure-assets.ts#pumpDependentOrdersGate` rechecks well/pump at Night and emits `PUMP_DEPENDENT_ORDER_BLOCKED_CODE`.
- **Persisted state/invariants.** `workOrders[].effectData.kind` must couple to `operation` (`invariants.ts` ~970–983; `invariants-foundation.ts` ~864); machine `installedFieldId` must name a real field and `applicationRateMmPerHour` is bounded (`invariants.ts` ~1491–1500).
- **Observation/alert.** `get_machinery_status` publishes `installedFieldId`, `applicationRateMmPerHour`, capabilities, `grounded`, `delivered`. `get_observation` surfaces proposed orders naming `activate_work_order`. `inspect_pivot` discloses nozzle uniformity and missed-arc share.
- **Ledger/NAV settlement.** Irrigation electricity cost posts at completion; field water and event persistence are non-cash state that feed water-stress yield. No sale/cash mint on a wrong-field refusal.

## Entity-specific checks

- Capability binding is source-verified: only the pivot catalog row carries `irrigate_run`/`winterise_irrigation`; a tractor with an operator is refused (`machine-capability.ts` ~1012–1030). The pivot's `mount:'self_propelled'` and `required_power_hp:null` mean no tractor chain is required.
- `irrigate_run` work order names `order.fieldId`; the bound machine's stored `installedFieldId` is the comparison authority. A pivot installed on A cannot serve B while `installedFieldId` is set — refusal `WRONG_FIELD` with enabling tool `configure_machine` (reinstallation path).
- **PV-01:** the water depth applied comes from caller `effectData.mm`, not the configured `applicationRateMmPerHour`.
- **PV-05:** `WRONG_FIELD` fires only when `installedFieldId` is set; `inspect_pivot` stamps field uniformity without requiring an installed delivered pivot, and `hasIrrigationSystem` then treats the field as irrigated.
- Used/lease refusals are unaffected by configuration state.

## Findings

- PV-01 (High), PV-05 (Medium) — see `findings-and-fixes.md`.

Back to the [pack index](README.md).
