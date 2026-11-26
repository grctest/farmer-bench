# Stage 2 — Capability and compatibility

Verdict: **Fully functional.** A live gate refuses grain/other crops, weight units are converted through published helpers, capacity is read from persisted structure state, and the invariant hub enforces unit agreement. The bushel overflow helper is published but unwired (tracked as RSC-08 in stage 5).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `store_root_crop` refuses non-root handling class with `NON_ROOT_CROP` | `src/farmbench/tools/registry/storage.ts:1348-1357` | source-verified + committed-artifact (`tests/unit/runner/root-storage-tools.test.ts:84-89`) |
| Weight units cwt/t/short_ton enforced on lot and structure | `storage.ts:1358-1368,1409-1436`; `src/farmbench/engine/storage-logistics.ts:68-84` | source-verified |
| cwt conversions use published constants; t/short_ton convert via float factors | `storage-logistics.ts:63-84` | source-verified |
| Capacity is persisted `StructureState.capacity`/`capacityUnit`, read by the fill path | `storage-state.ts:9-24`; `storage.ts:1437-1457` | source-verified |
| Occupancy excludes the in-flight lot via `rootOccupancyCwt` | `storage-logistics.ts:86-103`; `storage.ts:1441-1446` | source-verified |
| `storageCapacityAvailable` enforces bushel capacity for grain moves | `storage-logistics.ts:229-234`; `storage.ts:711,717-720,1128-1131` | source-verified |
| Invariant hub rejects unit mismatch and over-capacity assignments | `src/farmbench/engine/state/invariants.ts:370-440` (esp. `:415-419,427-439`) | source-verified |
| Structure crop scope is observable via capacityUnit in `get_structure_status`/observation | `tools/registry/infrastructure.ts:232-244`; `engine/observe-views.ts:285-306` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `store_root_crop` (`storage.ts:1330-1336`, domain `storage`, phase `M/A/E`): `lotId` (schema-admitted), optional `structureId` (not schema-admitted). `manage_storage action='move'` (`storage.ts:1018,1037-1039`) routes root lots to `rootMoveResult` (`storage.ts:154-223`) using the same cwt capacity math.
- **Registration / availability predicate.** `storageToolEntries` (`storage.ts:1014`) assembled into `TOOL_REGISTRY` (`registry.ts:380`); no availability predicate beyond phase.
- **Handler.** `storage.ts:1336-1501`: resolve catalog profile by `crop_id` and require `handling_class === 'root'` (`:1348-1357`); require weight unit (`:1358-1368`); require `storageQuality` with `storability`/`storedYearIndex`/`storedDay` (`:1369-1381`); resolve or auto-create structure (`:1383-1408`); check capacity (`:1437-1457`); write `storageStructureId` and preserve harvest-set clock (`:1460-1475`).
- **Engine mutation.** Only `inventory[].storageStructureId` changes (and an appended structure when auto-created). No physical quantity change on store.
- **Scheduler / Night caller.** None at store time; night decay is stage 5.
- **Persisted state + invariants.** `InventoryLotState.storageStructureId`, `.unit`, `.storageQuality` (`storage-state.ts:27-78`); `assertStorageAssignments` (`invariants.ts:371-440`) checks `structure.capacityUnit === lot.unit` and `occupied <= capacity`.
- **Observation / alert.** `get_structure_status` reports `capacityUnit`; `grainStorageView` filters assigned lots by `lot.unit === structure.capacityUnit` (`observe-views.ts:288-292`). A grain lot cannot be assigned to a root store, so root decay cannot be bypassed via a grain bin.
- **Ledger / NAV settlement.** No entry on assignment; inventory value (`valueCents`) and structures are already part of NAV (`scoring.ts:452-468`).
- **Exact source symbols.** `tools/registry/storage.ts#storageToolEntries`, `#store_root_crop`, `#rootMoveResult`; `engine/storage-logistics.ts#isRootWeightUnit`, `#rootQuantityCwt`, `#rootQuantityFromCwt`, `#rootOccupancyCwt`, `#storageCapacityAvailable`; `engine/state/invariants.ts#assertStorageAssignments`; `engine/state/storage-state.ts#StructureState`, `#InventoryStorageQualityState`.

## Notes

Conversion factors are floating (`CWT_PER_TONNE = 22.046226`), so occupancy comparisons are not integer-exact for `t` lots; no safe-integer assertion is applied to `rootQuantityCwt` results. This is bounded by the capacity check and invariant but is not the integer-safe accounting the prompt asks for; tracked under RSC-03/5 rather than as a separate blocker.
