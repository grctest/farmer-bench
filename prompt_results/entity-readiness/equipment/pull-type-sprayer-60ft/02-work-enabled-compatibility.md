# 02 — Work enabled and compatibility

## Verdict

**Partially functional (source-verified).** The 75 hp floor, capability check,
0.5 h attach time, unique `spray_field` registration and operator
certifications exist. However the attachment is not required on the binding
path, so a bare tractor can execute a spray order and bypass the hp gate and
sprayer wear (PTS-60-01); a spray can also book with no crop (PTS-60-02) and the
closed `spray_field` schema cannot carry `attachmentId` (PTS-60-12).

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| One spray tool, no shadow `spray` registration | `src/farmbench/tools/registry.ts` | `spray_field` (order 15) only; registry throws `duplicate tool name`; no `spray` tool | source-verified |
| `spray` in catalog and operation coverage | `catalog/equipment.ts` | present; `assertOperationCoverage` sees it through the sprayer implement | source-verified |
| 75 hp check | `machinery.ts#checkMachineConfigure` | rejects `powerHp < requiredPowerHp` with `IMPLEMENT_INCOMPATIBLE` and a "75 hp" reason | source-verified |
| hp check at dispatch | `scheduler/machine-capability.ts#machineCapabilityVerdict` | same check when `attachment !== undefined` | source-verified |
| hp check when no attachment | `machineCapabilityVerdict` `mountedOperation` set (till/roll/weed/stone_pick) | **`spray` excluded → bare tractor passes** | source-verified (PTS-60-01) |
| Activation payload requires implement for spray | `tools/registry-work-order-activation.ts#resolveMachineBinding` | `tractorImplement` only for till/roll; spray not required | source-verified (PTS-60-01) |
| 0.5 h attach/switch time | `machinery.ts#ATTACH_SWITCH_HOURS`, `checkMachineConfigure`, `registry-work-order-activation.ts` | `switchHoursPending` added to the order; scheduler consumes it | source-verified |
| Travel at 8 kph | `machinery.ts#SWITCH_TRAVEL_KMH`, `travelSpeedKphFor` fallback 8 | switch km charged; field plan uses travel | source-verified |
| Auto plan rate uses boom | `registry-work-orders.ts#createOperationWorkOrder` | 18.3 m width and 7 ac/h from the catalog row | source-verified |
| Operator certifications | `registry-work-order-activation.ts` (`sprayer_applicator`, `wps_handler`) | enforced at activation | source-verified |
| Labelled chemical required | `createSprayWorkOrder` | product must exist, `category: crop_protection`, unit `L` | source-verified |
| No crop requirement | `createSprayWorkOrder` | no `NO_CROP` check; label crop check is vacuous when `cropStand` undefined | source-verified (PTS-60-02) |
| Schema carries attachment id | `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `machineId`/`implementId`/`operatorId` only; no `attachmentId` | source-verified (PTS-60-12) |

## Trace

`spray_field` (field_work) → `workWindowBlock` → `sprayDriftDecision` →
`sprayThresholdBlock` → `labelRateExceeded` → `duplicateSprayForField` →
`createSprayWorkOrder` → `checkStandardSprayBlocks` (label/PHI/REI/plant-back/
buffer) → `createOperationWorkOrder` (7 ac/h from catalog) →
`maybeActivateCropWorkOrder` → `activateCropWorkOrderCore` →
`resolveMachineBinding` → `checkMachineConfigure` → `machineCapabilityVerdict`
→ stamps attachment on the tractor and adds `switchHoursPending`.

`configure_machine` (`machinery-configure.ts`) is the alternative path that
stamps `machine.attachmentId`/`configure.attachmentId`, passes
`checkMachineConfigure` for the 75 hp floor and posts its own switch charge.

## Findings

- **PTS-60-01 (High)** — Bare tractor spray path; see findings file.
- **PTS-60-02 (High)** — No crop-stand requirement.
- **PTS-60-12 (Low)** — `spray_field` schema omits `attachmentId`.

## Regression scenarios

- Positive: `configure_machine { machineId: 'utility_tractor_75',
  attachmentId: 'sprayer_pull_60ft' }` → OK, `switchHours = 0.5`, then
  `spray_field` + activation → OK.
- Negative: 50 hp power unit with the sprayer attached → `IMPLEMENT_INCOMPATIBLE`
  (reason names 75 hp) with no order activation and no attach charge.

