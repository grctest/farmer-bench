# Stage 2: Work enabled and compatibility

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `machineryToolEntries` exposes the attachment/configure path; `TOOL_BY_NAME` duplicate guard |
| Reachable | PASS | 150 hp tractor, operator and seed bound through work-order activation/capability verdict |
| Executed | PASS | `checkMachineConfigure` gate at configure and activation; switch time charged |
| Effective | PASS | underpowered tractor refused with `IMPLEMENT_INCOMPATIBLE`; unattached/seedless plant cannot run |
| Observable and recoverable | PASS | reason text names required hp; `enablingTool` hints on capability refusals |
| Settled and durable | PASS | 0.5 h switch charged to the bound active order; invariants post-invoke |
| Repeatable and economical | NOT VERIFIED | no seed executed |

## Complete trace

- **Public tool/action.** `configure_machine` (`machinery-configure.ts#configureMachineToolEntry`, order in machinery/configure domain) with `machineId`, `nextAttachmentId`, `nextHeaderId`, `optionIds`; `plant_field` (`field-work.ts:291`, the only registered `plant` tool name; its handler helper is `registry-work-order-planting.ts#createPlantingWorkOrder`); `activate_work_order` (`scheduler.ts:388`). No second shadow `plant` registration: grep of `tools/` finds exactly one `name: 'plant_field'`.
- **Registration / availability.** Registry names are frozen and duplicate names throw during construction (`tools.ts`/`lat.md/tools`). `availableToolsForState` filters phase/domain; machinery configure entries are separate registries by design (`lat.md/tool-plumbing#Machinery and operations tools`).
- **Handler / engine gate.** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (lines 849–981) refuses `powerHp === null || powerHp < requiredPowerHp` with code `IMPLEMENT_INCOMPATIBLE` and reason `implement needs 150 hp but the power unit offers X hp` (lines 913–927). Also refuses an implement whose `implementCapabilities` omit the requested operation (lines 928–939) and a combine-mounted header on a non-combine (lines 943–954). `configureMachineToolEntry` resolves catalog power/attachment and calls `factoryOptionCapabilityMismatch` so `no_till_coulter`/`precision_seed_meter` (both `requiresCapability: 'plant'`) cannot be bolted onto an incapable unit (lines 449–475). `machineCapabilityVerdict` refuses grounded/laid-up/out-of-service machines and attachments (`scheduler/machine-capability.ts`, lines 185, 641–652); `src/farmbench/engine/scheduler/work-orders.ts#activateWorkOrder` threads the same verdict from `activateOperationWorkOrder`.
- **Engine mutation.** On attachment change, `checkMachineConfigure` returns `switchHours = ATTACH_SWITCH_HOURS = 0.5` plus `switchKm = 0.5 × SWITCH_TRAVEL_KMH = 4 km` (lines 955–980; constants at lines 778–783). The configure handler stamps the pairing on the machine and charges the active bound order.
- **Seed requirement.** `runScheduler` consumes seed exactly once when the order first binds; a shortfall leaves the order queued with `SEED_INVENTORY_SHORTFALL` and `order_input` (`scheduler/index.ts#runScheduler`, lines 1440–1477). No unattached or seedless `plant` can progress to a stand.
- **Scheduler / Night / state / observation / ledger.** Same seams as stage 3–5; `get_machinery_status` publishes attachment/options; `assertStateInvariants` validates bound machine/operator uniqueness.
- **Exact symbols / evidence.** `machinery.ts#checkMachineConfigure`, `ATTACH_SWITCH_HOURS`, `SWITCH_TRAVEL_KMH`, `scheduler/machine-capability.ts#machineCapabilityVerdict`, `registry-work-order-activation.ts#activateOperationWorkOrder`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `field-work.ts#fieldWorkToolEntries`. **Source-verified.**

## Entity-specific checks

- The 150 hp floor is catalog-derived (`required_power_hp: 150`); a 75 hp utility tractor is refused, the 150 hp row-crop tractor binds — consistent with the priority tests cited in `lat.md/tests`.
- Attach/switch cost 0.5 h at 8 kph is charged to the active order.
- Factory options are capability-checked at both configure and purchase (the no-till option's *effect* gap is stage 9 / `PL16-NO-TILL-OPTION`).
- `crop_scope` is `[]` (unrestricted), so the generic planter can plant any catalog crop; this is a separate crop-entity concern, not a 16-row wiring defect.

## Findings

None open at this stage. Historical `PL16-OPTION-ONLY` is corrected in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
