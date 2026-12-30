# 2. Capability and compatibility

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Weight units are the only root-storage units | PASS | `isRootWeightUnit` (`storage-logistics.ts:289`) admits `cwt`, `t`, `short_ton`; `rootQuantityCwt` (`:294`) / `rootQuantityFromCwt` (`:305`); `store_root_crop` refuses other units with `INVALID_ROOT_UNIT` (`storage.ts:3134`). |
| Grain lot refused (no silent conversion) | PASS | `store_root_crop` checks catalog `handling_class === 'root'` and `root_crop` flag → `NON_ROOT_CROP` (`storage.ts:3116-3128`); `store_grain` requires `grain`/`oilseed` handling class and refuses non-bu units. |
| Capacity is persisted and read by the fill path | PASS | `occupiedCwt = rootOccupancyCwt(...)`; capacity from `structure.capacity` via `rootQuantityCwt` (`storage.ts:3280-3306`). `storageCapacityAvailable` is not on this path but cannot be bypassed. |
| Overfill refusal with specific code + overflow signal | PASS | `CAPACITY_EXCEEDED` includes `occupiedCwt`, `quantityCwt`, `capacityCwt`, `capacityShortfallCwt`, `storageOverflowBu` (derived 60 lb/bu equivalence) and `enablingTool: 'build_root_storage'` (`storage.ts:3290-3308`); move path returns `UNSAFE_STORAGE`. |
| Unit consistency / integer safety | PARTIAL | `t → cwt` multiplies by `22.046226`, so occupancy and overflow are fractional for metric-tonne stores; capacity checks tolerate finite floats and `assertStorageAssignments` compares raw same-unit sums. See **RC-10**. |
| Crop scope observable | PASS | Structure rows publish `capacityUnit`, `usedCwt`/`capacityCwt`, `status`, and `enablingTool: 'store_root_crop'`; `store_root_crop` response publishes `storageTemperatureC`, `storageHumidityPct`, `handlingNotes`, channels. |
| Root lot accepted | PASS | `store_root_crop` accepts a potato/sugar-beet lot with a root quality record; capacity and unit gates then apply. |

## Complete trace

- Public tools: `store_root_crop` (`storage.ts:3056`), `manage_storage action=move` (`storage.ts:2593/2003`).
- Gates in order: lot exists → catalog root profile → root unit → quality record → clampHoldDays 10–30 → structure exists/auto-found → same unit → capacity via `rootOccupancyCwt` vs `rootQuantityCwt(capacity)`.
- Persisted fields: `InventoryLotState.storageStructureId`, `unit`, `quantity`; `StructureState.capacity`, `capacityUnit`.
- Invariants: `engine/state/invariants.ts#assertStorageAssignments` checks structure exists, `capacityUnit === lot.unit`, finite occupied ≤ capacity.
- Observation: `get_storage_status` row per structure + `usedCwt`/`freeCwt`; `storageOverflowBu` published on refusal only.

## Findings

- **RC-10** (Low) — fractional cwt conversion for `t` stores.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: gates exist and are live; integer-safety gap only
