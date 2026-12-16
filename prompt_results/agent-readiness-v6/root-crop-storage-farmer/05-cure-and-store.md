# Stage 5 - Cure and store

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `store_root_crop` registered once at order 26.5, storage domain, M/A/E; `build_root_storage` and `manage_storage` also registered. |
| Reachable | Pass | Requires a root lot with a curing/storability record and a compatible root weight unit. |
| Executed | Pass (source) | Handler validates profile, unit, capacity, clamp hold, then persists storageQuality. |
| Effective | Partial | Stored quality decays at Night through one writer, but clamp protection is caller-forgeable (`F24-01`). |
| Observable/recoverable | Pass | `CAPACITY_EXCEEDED` carries overflow and `build_root_storage`; `INVALID_CLAMP_HOLD_DAYS` is specific. |
| Settled/durable | Pass (source) | Auto-built structure posts cost + owner hours once; lot record persists. |
| Repeatable/economical | Partial | A second lot fits if capacity allows; no run evidence. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Root handling profiles exist for potato and sugar beet (`handling_class: root`, null grain drying fields) | `src/farmbench/catalog/data/grain-handling.json` | SV |
| Root capacity is compared in hundredweight | `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt`, `#rootOccupancyCwt` | SV |
| Allowed root units are `cwt`, `t`, `short_ton` | `src/farmbench/engine/storage-logistics.ts#isRootWeightUnit` | SV |
| Structure is auto-created at a posted cost and owner hours when absent | `src/farmbench/tools/registry/storage.ts#findOrCreateRootStructure` | SV |
| Night root decay has exactly one writer | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, called at `src/farmbench/engine/agronomy.ts:2196`; market-system skips root lots (`src/farmbench/engine/market-system.ts:607`) | SV |
| Clamp condition scales monthly rot | `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` | SV |
| A paid protected-clamp exit exists at 1,200 cents | `src/farmbench/tools/registry/storage.ts#PROTECT_CLAMP_COST_CENTS`, `#protectClampPaid` -> `src/farmbench/engine/crop-quality.ts#protectClampLot` | SV |
| `store_root_crop` defaults `clampCondition` to `protected` from a bare caller argument with no ledger posting | `src/farmbench/tools/registry/storage.ts` (`store_root_crop` invoke, clampCondition block) | SV |

## Trace

- Tool/schema: `store_root_crop` (storage, order 26.5, M/A/E); args include `lotId`, `structureId`, `temperatureC`, `relativeHumidityPct`, `ventilationOn`, `clampCondition`, `clampHoldDays`, `frostProtection`.
- Availability: provider-visible storage entry; requires existing root lot.
- Handler/engine mutation: validates `handling_class === 'root'` plus `root_crop` flag, weight unit, quality record; persists `storageStructureId` and `storageQuality` fields.
- Scheduler/Night caller: `advanceStoredCropQuality` and `applyRootFrostExposure` run in the agronomy Night pass; no separate storage Night pass for roots.
- Persisted state/invariants: `InventoryLotState.storageQuality` (cropId, storability, storedYearIndex/Day, clampCondition, clampHoldDays, ventilationOn, optional holding temp/RH).
- Observation/alert: `potatoHoldingWindow` advisory in the result; storage status reads lots.
- Ledger/NAV settlement: structure build cost posts when auto-created; protection cost posts only on `manage_storage protect_clamp`.
- Rejection/recovery: `NON_ROOT_CROP`, `INVALID_ROOT_UNIT`, `NO_ROOT_QUALITY`, `INVALID_CLAMP_HOLD_DAYS`, `CAPACITY_EXCEEDED` (with `build_root_storage`), `INVALID_ROOT_STRUCTURE`; all non-destructive.

## Notes

`manage_storage action=prep_bin` is a bushel-bin action and is not root curing (doc: `lat.md/crop-operations.md#Hauling and storage`). Grain drying fields are null for root profiles, so `safeStorageMoisture`/bin-prep do not apply to roots; the commodity shrink path explicitly skips root weight units to avoid a second debit (`src/farmbench/engine/market-system.ts:607`).
