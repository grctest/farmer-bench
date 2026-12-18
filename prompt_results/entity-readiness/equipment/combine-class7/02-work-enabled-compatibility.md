# Stage 2: Work enabled and compatibility (power, mount, crop scope, headers/options)

**Stage verdict: Fully functional** — all claims **source-verified** from current `src/`; no runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | PASS | `configure_machine` once in `machinery-configure.ts`; `start_work_order`/activation in work-order registry |
| Reachable | PASS | phase `M/A/E`, no hidden prerequisites; header gate reads persisted/catalog state |
| Executed | PASS | `checkMachineConfigure` and `headerCoversCrop` run in tool and at activation; mismatch refuses with `IMPLEMENT_INCOMPATIBLE` |
| Effective | PASS | header/attachment stamps and switch hours/km persisted; matched header mints graded grain lots |
| Observable and recoverable | PASS | status exposes `headerId`, `configure`, `combineSettings`; refusal carries `enablingTool: configure_machine` |
| Settled and durable | PASS | switch time charged to bound order; state survives post-invoke invariants |
| Repeatable and economical | NOT VERIFIED | no seeded dispatcher run was executed |

## End-to-end trace

| Step | Current source (exact symbol) | Evidence |
|---|---|---|
| Capability catalog | `equipment.json#combine_class7.capabilities = [harvest, unload_grain, transport_machine]`; `catalog/equipment.ts#EQUIPMENT_OPERATIONS` admits all three; `#validateMachine` validates header mount/crop-scope and power rows | source-verified |
| Configure tool | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`: resolves header by `resolveFleetBinding` (owned, delivered, not grounded/laid-up/lease-expired/overdue); reads catalog `crop_scope`; refuses when `!headerCoversCrop(crop_scope, cropId)` with `IMPLEMENT_INCOMPATIBLE`; validates `power_hp` vs `required_power_hp`, mount `combine`, capability and loader sub-tasks through `checkMachineConfigure` | source-verified |
| Header switch cost | `src/farmbench/engine/machinery.ts#checkMachineConfigure` computes `switchHours = (attachChanged ? ATTACH_SWITCH_HOURS 0.5 : 0) + (headerChanged ? HEADER_SWITCH_HOURS 1 : 0)`, `switchKm = round(switchHours × (switchTravelKmh ?? SWITCH_TRAVEL_KMH 8) × 100)/100` → 1 h / 8 km for a header switch | source-verified |
| Crop scope at activation | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (lines 522–556, 802–870) rechecks `headerCoversCrop` against `order.effectData.cropId`/field crop and catalog header row; `src/farmbench/tools/registry-work-order-activation.ts#activate_work_order` forwards the verdict code and data | source-verified |
| Mismatch pricing | `src/farmbench/engine/harvest.ts#headerMismatchOutcome` (18% `HEADER_MISMATCH_LOSS_PCT`, 5% `HEADER_MISMATCH_DOCKAGE_RATE`) and `#headerMismatchAtOrder` (`IMPLEMENT_INCOMPATIBLE`/`configure_machine`); `harvestToInventory` applies the mismatch to minted lot quantity/value; caller in `src/farmbench/engine/crop-completion-harvest.ts#applyCropWorkOrderCompletion` | source-verified |
| Grain mint | `src/farmbench/engine/harvest.ts#harvestToInventory` → `src/farmbench/engine/crop-completion-harvest.ts` (line ~1407) mints the lot `L-<order id>` with persisted quantity/value/moisture/test weight; a matched header harvest therefore produces real inventory | source-verified |
| Options | `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` + `#resolveFactoryOptions`/`parseAcquisitionOptions` charge price and stamp weight; `checkMachineConfigure` rejects capability-mismatched options | source-verified |

## Entity-specific checks

- A header whose `crop_scope` excludes corn/corn_early/sorghum/sunflower is refused at configure and again at activation; a wrong-attachment override is priced, not free.
- A combine mount header cannot be fitted to a non-combine power unit (`checkMachineConfigure` hard rule).
- Out-of-window combine settings cannot be smuggled in at activation: `combineSettingsInBounds` is checked in `registry-work-order-activation.ts` (see Stage 4).

## Findings

- No stage-specific finding. The generic "calibration clock covers only twelve kinds" item from the prior audit does not apply to `combine_class7`, which is one of the twelve.

Back to the [index](README.md).
