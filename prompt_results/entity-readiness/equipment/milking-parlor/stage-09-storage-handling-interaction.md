# Stage 9 — Interaction with the enterprise it serves (milking parlor)

The asset's output is consumed by downstream settlement; claims are limited to the path this entity directly depends on.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Storage capacity | source-verified | `engine/storage-logistics.ts:371-389` `storageCapacityAvailable` and `storedQuantityInStructure` bound lot intake; `engine/drying.ts:91,122` `safeStorageMoisture` gates wet lots. |
| Failed bin spoilage | source-verified | `engine/infrastructure-assets.ts:691-719` `FAILED_BIN_SPOILAGE_STEP=0.25`; `failedStorageSpoilageFactor` is called by `engine/market-system.ts:388` and `tools/registry/storage.ts:1563`. |
| Dryer | source-verified | `engine/drying.ts:55` `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR=500`; 0.02 gal/bu/point at `calibrated-livestock.ts#dryingFuelGalPerBuPerPoint`. |
| Parlor to tank | source-verified | `tools/livestock/registry-livestock.ts:1386-1470` writes components/SCC and wear; `engine/livestock-tick.ts:1173-1195` consumes tank cooler state. |

## Complete trace

- **Executed** — completion hooks call the matching engine applier exactly once.
- **Effective** — inventory/lot/field/herd state changes, not just a notice.
- **Settled** — ledger entries post once; no grain, milk or stand is minted from a rejected action.
- **Observable** — notices and status disclose capacity/spoilage/grade state.

## Stage verdict: **Partially functional**

Applicable findings: parlor-cow, dairy-obs.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
