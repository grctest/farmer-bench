# Stage 7 — Live callers

Question: are the four deposit helpers reached from a tool-driven work order, or only from tests?

## What works

- **source-verified** `applyFertilizerToZones` and `applyManureToZones` are called from
  `crop-zone-commit.ts#applyZoneDECommit` (`:1403` and `:195` via
  `applyPenManureZoneSpread`), which is called from the scheduler's zone-commit loop
  (`scheduler/index.ts:1173,2659`) driven by tool-created work orders.
- **source-verified** `spreadPestZoneToZone` is called from `applySpilloverProducer`
  (`crop-zone-commit.ts:1752,1761`), itself live inside `applyZoneDECommit`
  (`:994,1263,1274,1312,1351,1377,1422,1484,1518`).
- **source-verified** `sprayDamageForDeposit` is called from the live spray path
  (`crop-operations.ts:1157`).
- **source-verified** `applyPenManureZoneSpread` is called from `crop-zone-commit.ts:1312`.

## Gaps

- `bufferMaskBlocked` is the exception: no production caller (stage 4).

## Fix

- Wire `bufferMaskBlocked` into the deposit path (stage 4).
