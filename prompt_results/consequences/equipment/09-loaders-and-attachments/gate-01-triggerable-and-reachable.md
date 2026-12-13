# Gate 1 - Triggerable and reachable

Public construct/configure/maintenance/Night paths reach every misuse, overload,
fuel, structural, safety and defect case for all four ids.

## Reachable (source-verified)

- **Catalog ids:** `skid_loader` (`equipment.json:412`), `skid_loader_bucket`
  (`:441`), `skid_loader_blade` (`:470`), `skid_loader_forks` (`:499`), all
  `construct` capable; loader rated 1.5 t, bucket 0.8 t, blade 1.2 t, forks 1.0 t.
- **Buy/lease:** `buy_machine`/`lease_machine` mint an instance with a generated
  `machineId`, fuel tank and condition (`tools/registry/machinery.ts:1244`,
  `:1880`).
- **Configure:** `configure_machine` -> `checkMachineConfigure`
  (`machinery.ts:885`) validates attachment capability, mount, hp and
  (when a sub-task is passed) loader suitability/overload.
- **Construct order:** `createOperationWorkOrder` requires `structureId` or
  `assetId` and stamps `CONSTRUCT_CONDITION_GAIN_PCT`
  (`registry-work-orders.ts:400-460`; `infrastructure-assets.ts:110`).
- **Condition gain:** structure path at `crop-operations.ts:1595-1602`;
  infrastructure path via `repair_infrastructure_asset` with the completed
  work-order id (`tools/registry/infrastructure.ts:280-340`).
- **Storm/flood:** event system calls `applyStructureWeatherDamage`
  (`events.ts:1192`), `applyMachineStormDamage` (`:1199`) and
  `applyFloodAssetExposure` (`:1220`).
- **Night infrastructure failure:** `advanceInfrastructureNight`
  (`infrastructure-assets.ts:3217`) from the Night automation pass
  (`automation.ts:507`), seeded failure and due notices.
- **Fire/spill:** fleet-wide `rollMachineFireIgnition`, `settleMachineSpills`
  (`machinery-system.ts`), `recordMachineSpill`, `cleanMachineSpill`
  (`machinery.ts`).
- **Safety:** `loaderOperatorSafetyGate` (`labor.ts:663`) reached only from
  `machineCapabilityVerdict` (`machine-capability.ts:488`) inside the
  `subTask !== undefined` branch.

## Unreachable

- A construct **work order** carries no `subTask`; `construct_structure` effect
  fields are `structureId/conditionGain/requiredAttachmentId/attachmentKind`
  (`scheduler/work-orders.ts:343-360`) and `construct_infrastructure` is
  `assetId/conditionGain`. So `constructAttachmentGate` and
  `loaderOperatorSafetyGate` never run for actual construct work (F2).
- `loaderHazardFires` has no caller; `applyMachineWear`'s `loadT`/`ratedLoadT`
  inputs are never supplied (F1).
- No seeded construct-defect roll exists (F5).

## Verdict

Reachable: purchase, configure checks, paid construct, condition gain, storm,
flood, inspection/repair, fire, spill. Not reachable: work-order-level
suitability, overload wear, tip/rollover hazard.
