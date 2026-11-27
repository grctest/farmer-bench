# Stage 2 — Work enabled and compatibility — Self-propelled sprayer (`sprayer_self_propelled`)

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: power/capability/mount gate | `engine/machinery.ts#checkMachineConfigure:701` |
| source-verified: catalog+state binding gate | `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:91` |
| source-verified: attach 0.5 h / header 1 h / 8 kph switch | `engine/machinery.ts#ATTACH_SWITCH_HOURS:634, #HEADER_SWITCH_HOURS:636, #SWITCH_TRAVEL_KMH:639` |
| source-verified: catalog travel speed helper has live callers | `engine/machinery.ts#travelSpeedKphFor:663; tools/registry/machinery-configure.ts:241; tools/registry-work-order-activation.ts:1455` |
| source-verified: applicator + WPS certification gates | `engine/safety.ts:78; engine/scheduler/index.ts:178-184; tools/registry-work-order-activation.ts:364` |
| source-verified: spray and transport capabilities in catalog | `catalog/data/equipment.json#sprayer_self_propelled` |

## Full implementation trace

**Public tool/action.** `configure_machine` (`tools/registry/machinery-configure.ts:31`), `activate_work_order` (`tools/registry-work-order-activation.ts`), scheduler auto-dispatch.

**Schema/registration.** Hand-written closed schema admits attachment/header aliases; no shadow entry.

**Availability.** `machineCapabilityVerdict` checks out-of-service, expired lease, lay-up, delivery, service-due and ground trafficability before binding; capability comes from the bound catalog row, never a caller label.

**Handler → engine mutation.** `checkMachineConfigure` refuses an implement whose `required_power_hp` exceeds the power unit's catalog `T3 sprayer` power or whose capabilities omit the operation, and refuses a `mount:'combine'` header on a non-com combine; switch hours are returned and consumed as `switchHoursPending`/labour hours (`machinery-configure.ts:592-630`).

**Scheduler/Night.** Both activation and auto-dispatch call the same capability verdict; `headerCoversCrop` (`machinery.ts:797`) and `harvestImplementCoversCrop` (`machine-capability.ts:77`) enforce crop scope at harvest.

**Persisted state.** `attachmentId`/`headerId`, `switchHoursPending`, `totalDistanceKm`/`remainingDistanceKm` persist on the order and machine.

**Observation/alert.** `NOTICE_TOOL_BY_CODE` maps incompatibility/service codes to `configure_machine`/`schedule_maintenance`; status shows configured implement.

**Ledger/NAV.** No direct cash posting; a failed bind leaves state unchanged.

## Conclusion

Power, mount, crop-scope and service/lay-up gates are enforced from state and catalog on the live binding path. Fully functional; see finding on work-plan speed default.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
