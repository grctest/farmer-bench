# Gate 4 — Propagating

## Outcome

**Partially functional (source-verified).**

Real coupling exists from a broken/grounded loader to work-order pauses and every
construct order on that machine, from a failed drainage asset to field-block gates and
tile-drainage derate, and from storm/flood to structure/machine condition and NAV. Two
required spread paths are **not** populated: runoff never spreads to adjacent fields
(`spreadToFieldIds` is never written), and failed fence/gate assets do not block field
work (only `ditch`/`culvert`/`lane`/`field_entrance` do).

## Live coupling paths (source-verified)

| From | To | Mechanism |
|---|---|---|
| Loader breakdown / grounding / dry tank | Every active construct order bound to that machine | `machinery-system.ts` pause + `MACHINE_GROUNDED` / `MACHINE_BREAKDOWN` notices; `machineCapabilityVerdict` re-run each tick (`scheduler/index.ts` ~1059) |
| Loader service overdue | Binding refused (`DUE_SERVICE`) | `machineCapabilityVerdict`; `schedule_maintenance` enabling tool |
| Failed `ditch`/`culvert`/`lane`/`field_entrance` | Field work blocked; paddock assignment blocked; tile drainage derate | `infrastructureBlocksField`, `infrastructureFieldGate`; `DRAINAGE_ASSET_KINDS`; `applyInfrastructureServiceDerates` → `field.drainage.assetServiceFactor` → `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts`); `validatePastureAssignment` (`housing.ts`) |
| Failed drainage asset | Persisted `runoffStamps` on the asset's field | `advanceInfrastructureNight` → `stampDrainageRunoff` (water 10 mm, soil 150 kg/ha) |
| Persisted runoff | Extra flood exposure on the same field | `floodRunoffExposureBonusPct` (≤10 pct) inside `applyFloodAssetExposure` |
| Storm (`hail`, etc.) | Damage to structures, infrastructure assets and unsheltered machines | `events.ts` → `applyStructureWeatherDamage` + `applyMachineStormDamage` |
| Flood | Asset damage (≤15 pct) and crop/worker hazard | `applyFloodAssetExposure`; flood exposure hook |
| Broken/grounded loader | Shared machine/crew capacity | `boundMachineIds`, scheduler capacity gate; cannot be sold while bound (`MACHINE_IN_USE`) |
| Failed `barn` | Herd housing capacity loss | `failedInfrastructureCount(state,'barn')`, `FAILED_BARN_CAPACITY_LOSS_HEAD = 20`, `barnCapacityLossHead` |
| Failed `grain_bin`/`silo` | Storage spoilage (`failedStorageSpoilageFactor`) | `infrastructure-assets.ts` |
| Failed `well`/`pump` | Pump-dependent crop orders blocked | `infrastructure-service.ts`, `PUMP_DEPENDENT_ORDER_BLOCKED` |

## Missing / partial propagation (source-verified)

1. **Adjacent-field runoff spread is never populated.** `stampDrainageRunoff` accepts
   `spreadToFieldIds`, but no caller passes it (`rg spreadToFieldIds`: only the type and
   the function itself). A failed culvert therefore ponds only its own field; the prompt's
   "bad grade floods adjacent fields" worst case is not reachable. (F-08)
2. **Fence/gate failure has no livestock-escape consumer.** `fence`/`gate` are excluded
   from `DRAINAGE_ASSET_KINDS`, so `infrastructureBlocksField` does not block work; no
   engine path reads a failed fence/gate to release herds. (F-13)
3. **Neighbour liability** from a failed drainage asset is not implemented: there is no
   neighbour spread write for drainage failures (`offFarmSpreadPolicy` exists for a
   different spread domain).
4. **Construct orders do not propagate to field compaction**: `compactionUplift` is
   consumed only by planting physics (`crop-operations.ts:463`), not by construct
   completion (`applyFieldOperationCompletion` handles only `construct_structure`).

## Gate verdict

- Field-access, drainage, shared-capacity, storm/flood, structure/storage propagation:
  **yes** (source-verified).
- Adjacent-field flood spread, neighbour liability and fence/gate livestock escape:
  **no** (source-verified gap).
- Evidence class: **source-verified**; runtime not re-probed.

