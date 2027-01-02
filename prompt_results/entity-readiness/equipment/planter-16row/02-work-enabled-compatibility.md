# 02 — Work enabled and compatibility

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Tool / symbol | Evidence | Class |
|---|---|---|---|
| Single registration | `src/farmbench/tools/registry.ts` | registry asserts unique tool names; the only `plant` action is `plant_field` (`src/farmbench/tools/registry/field-work.ts:255`); no shadow plant/planter tool | source-verified |
| Plant work order | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` + `src/farmbench/tools/registry-work-orders.ts` | binds a tractor `machineId`, a configured planter attachment, an operator and seed; persists settlement terms in `WorkOrderEffectData` | source-verified |
| Power-unit binding | `machineCapabilityVerdict` / `activateOperationWorkOrder` | tractor-mounted ops require an attachment; verdict receives the catalog `required_power_hp` | source-verified |
| Power floor | `src/farmbench/engine/machinery.ts#checkMachineConfigure` | returns `IMPLEMENT_INCOMPATIBLE` with reason `implement needs 150 hp but the power unit offers <N> hp` when `powerHp < requiredPowerHp` | source-verified |
| Capability floor | same | `IMPLEMENT_INCOMPATIBLE`, `implement cannot perform <op>` when capability missing | source-verified |
| Attach/switch time | `checkMachineConfigure` (`ATTACH_SWITCH_HOURS = 0.5`) | `switchHours = 0.5` for a attachment change; charged through `order.switchHoursPending`, debited before productive hours | source-verified |
| Unattached refusal | `createOperationWorkOrder` + activation verdict | tractor-mounted `plant` without a bound attachment is refused before dispatch | source-verified |
| Seed requirement | `src/farmbench/engine/scheduler/index.ts` (`consumeSeedInventoryForPlantOrder`) | consumes matching seed when the order first binds; shortage leaves order queued with `SEED_INVENTORY_SHORTFALL` | source-verified |
| Tool surface | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | exposes attachment (`configure_machine`), status, acquisition | source-verified |

## Trace

`create_work_order` / `plant_field` → planting order records tractor `machineId`,
`configuredAttachmentId`, seed lot, target population and `effectData.kind =
'plant_crop'` → scheduler dispatch resolves `attachmentId` from
`order.configuredAttachmentId` and checks `machineCapabilityVerdict` (power,
capability, grounding, service) → on pass, `advanceWorkOrder` debits
`switchHoursPending` for the 0.5 h attachment change, then works acres at
`areaRateAcH = 9`.

## Findings tied to this stage

- **F-P16-07** (Low) — the underpowered-tractor rejection shares code
  `IMPLEMENT_INCOMPATIBLE` with a capability mismatch; the human-readable
  `reason` string disambiguates but there is no dedicated code.
- **F-P16-01** (Medium, ownership) — the planter's own condition does not scale
  planting throughput; only the tractor's condition factor applies (see stage 06).

## Verdict rationale

The 150 hp floor, 0.5 h attachment switch, single-registration rule and
seed/attachment gates are all live. The specific code and the condition-rate gap
keep this from "fully functional".

## Implementation update (2026-12-30)

All findings tied to this stage are implemented and verified; see the "Implementation status" table in findings-and-fixes.md.
