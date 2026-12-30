# 02 — Work enabled and compatibility (power, mount, crop scope, headers, options)

**Stage verdict: Partially functional (source-verified).** Header crop-scope
gating, the 18% mismatch pricing, mount checks, the 1 h / 8 kph switch cost and
`harvestToInventory` are real; the crop-scope check is not inside
`checkMachineConfigure` (it lives in the configure handler and
`machineCapabilityVerdict`) — prompt attribution drift.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Capabilities | combine carries `harvest`, `unload_grain`, `transport_machine` | `equipment.json`; `equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Grain tank | 350 bu `grain_tank_bu`; starting fleet stamps `grainTankCapacityBu: 350`, `grainTankBu: 0` | `equipment.json`; `engine/scenario.ts#buildStartingState` | source-verified |
| Header crop scope | `headerCoversCrop(scope, crop)` — empty scope = general purpose | `engine/machinery.ts#headerCoversCrop` | source-verified |
| Crop-scope gate | enforced in `configure_machine` handler and in `machineCapabilityVerdict` via `headerCompatibilityForCrop`; `checkMachineConfigure` checks mount/attachment/power only | `tools/registry/machinery-configure.ts`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` | source-verified |
| Mismatch loss | `headerMismatchOutcome(false, price)` → `lossPct: 18`, `dockageCentsPerBu = round(price × 0.05)`; applied in `harvestToInventory` (`quantity × 0.82`, value per bu net of dockage) | `engine/harvest.ts#headerMismatchOutcome`, `#harvestToInventory`; `engine/crop-completion-harvest.ts` | source-verified |
| Mismatch bypass | only via acknowledgement (`effectData.headerMismatch === true`); otherwise `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine` | `engine/scheduler/machine-capability.ts` | source-verified |
| Header mount | `headerMount === 'combine'` requires `powerUnitKind === 'combine'` | `engine/machinery.ts#checkMachineConfigure` | source-verified |
| Switch cost | `HEADER_SWITCH_HOURS = 1`; `switchKm = switchHours × switchTravelKmh` (default `SWITCH_TRAVEL_KMH = 8`) | `engine/machinery.ts#checkMachineConfigure`, `#HEADER_SWITCH_HOURS`, `#SWITCH_TRAVEL_KMH` | source-verified |
| Switch consequence | `configure_machine` adds `switchHours`/`switchKm` to the active order and charges worker hours | `tools/registry/machinery-configure.ts` (lines ~768–890) | source-verified |
| Harvest mint | `harvestToInventory` creates the graded `L-<orderId>` lot (unit, moisture, grade, value) | `engine/harvest.ts#harvestToInventory` | source-verified |
| Options | factory options capability-gated (`factoryOptionCapabilityMismatch`), price and weight stamped | `engine/machinery.ts#MACHINE_FACTORY_OPTIONS`, `#resolveFactoryOptions` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tools | `configure_machine`, `activate_work_order`, `harvest_field`, `start_work_order` |
| Registration | `tools/registry/machinery-configure.ts` (`configure_machine`), `tools/registry-work-order-activation.ts` (`activate_work_order`), `tools/registry/field-work.ts` (`harvest_field`) |
| Schema | provider schema via fallback (`headerId`, `cropId`, `attachmentId`, `optionIds`, `operation` all present); no placeholders |
| Availability | phase `M/A/E`; `configure_machine` gated by machine existence; activation gated by `machineCapabilityVerdict` |
| Handler | `configure_machine` validates machine+header, crop scope, writes `headerId`/`combineSettings`; activation resolves header and runs `machineCapabilityVerdict` |
| Engine mutation | `configure_machine` writes machine header/config and returns switch hours/km; harvest completion writes field stand→lot via `applyCropWorkOrderCompletion` |
| Scheduler / Night | `createMachinerySystem` Night pass applies loss/calibration; scheduler `runScheduler` gates active dispatch with the same verdict |
| Persisted state | `machine.headerId`, `configure`, `combineSettings`; inventory lot `L-<orderId>`; field stand cleared |
| Observation | `get_machinery_status` publishes `headerId`, `configure`, `combineSettings`; `get_field_status` publishes stand; `GRAIN_TANK_FULL` / `IMPLEMENT_INCOMPATIBLE` alerts name enabling tools |
| Ledger / NAV | harvest posting via crop completion (ledger), lot value enters `inventory` NAV |
| Invariants | `assertStateInvariants` → `invariants-foundation` bounds combine settings, grain tank, header ids; inventory lot checks |

## Findings touched

- **CC7-07 (Low)** — prompt attributes crop-scope gate to `checkMachineConfigure`.
- **CC7-03 (Medium)** — 350 bu tank is not published by `get_machinery_status`.

## Runtime

Not probed.

