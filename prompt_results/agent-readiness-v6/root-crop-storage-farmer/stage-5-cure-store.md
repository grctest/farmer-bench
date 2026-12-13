# Stage 5 - Cure and store

Building/using root storage, placing lots with catalog storability, Night decay and capacity, and the clamp regime. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `store_root_crop` registered once (order 26.5, `storage`, `M/A/E`); `manage_storage` actions and `build_root_storage` are registered in the same group | `src/farmbench/tools/registry/storage.ts:2793`; `#storageToolEntries` | source-verified | Pass |
| Root gate | Requires a catalog handling profile with `handling_class === 'root'` and, when a crop definition exists, the `root_crop` flag; else `NON_ROOT_CROP` | `storage.ts:2867-2890` | source-verified | Pass |
| Unit gate | Lot must be `cwt`/`t`/`short_ton`; structure capacity unit must match | `storage.ts:2891-2900,2973-2984`; `src/farmbench/engine/storage-logistics.ts#rootQuantityCwt` | source-verified | Pass |
| Curing/storability | Requires a `storageQuality` record with `storability`, `storedYearIndex`, `storedDay`; else `NO_ROOT_QUALITY` | `storage.ts:2902-2914` | source-verified | Pass |
| Structure required | A named structure must exist; with none, `findOrCreateRootStructure` finds a fitting store or builds one with a real cost, cash and owner-hour checks | `storage.ts:2943-2969`; `#findOrCreateRootStructure` (`:444-...`) | source-verified | Pass (prior F24-01 structure half fixed) |
| Capacity | Occupancy in cwt excludes the lot being placed; overflow returns `CAPACITY_EXCEEDED` with cwt shortfall and a bushel-equivalent display | `storage.ts:3001-3027`; `#rootOccupancyCwt` | source-verified | Pass |
| Clamp hold | `clampHoldDays` defaults to the catalog curing window clamped into 10..30; an explicit out-of-band value returns `INVALID_CLAMP_HOLD_DAYS` | `storage.ts:2915-2941` | source-verified | Pass |
| Clamp condition | `clampCondition` (or `frostProtection:true`) is caller-supplied and defaults to `protected`; it is persisted directly, and the Night loss multiplier is 1 for protected, 1.8 warm, 2.4 wet, 3 frozen | `storage.ts:2841-2858,3043`; `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`:266-273`), `:1444-1446` | source-verified | F24-01 (High) |
| Paid protection bypassed | The dedicated paid path `manage_storage` protect-clamp charges `PROTECT_CLAMP_COST_CENTS` (1,200), refuses an already-protected lot, and raises storability +0.1 to a 0.95 cap; `store_root_crop` does none of this | `storage.ts#protectClampPaid` (`:283-365`), `#PROTECT_CLAMP_COST_CENTS` (`:274`), `#protectClampLot` | source-verified | F24-01 (High) |
| Night decay | `advanceStoredCropQuality` applies storability-, clamp-, ventilation- and temperature/RH-scaled loss to lots with a storability record; live caller is agronomy | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`; `src/farmbench/engine/agronomy.ts:2150` | source-verified | Pass |
| Single writer | Market-system explicitly skips root weight lots so market shrink cannot double-apply with `advanceStoredCropQuality` | `src/farmbench/engine/market-system.ts:612-621,732-735` | source-verified | Pass |
| Not grain drying | `store_root_crop` never consults `safeStorageMoisture` or `binPrepSpoilageMultiplier`; root lots cure by storability, not dryer moisture | `src/farmbench/engine/drying.ts#safeStorageMoisture`; `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`; `storage.ts:2793-3092` | source-verified | Pass |
| Invariants | Storage quality enums and dates are validated by the sensing/marketing/water invariant | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:187-189` | source-verified | Pass |

## Notes

- The structure half of the prior High is fixed: a real structure is now found or built with a costed ledger posting and owner-hour limit (source-verified).
- The remaining half is the free clamp label: an agent can store with `clampCondition: 'protected'` (or omit it and get `protected`) and receive the best loss multiplier without paying `PROTECT_CLAMP_COST_CENTS` or satisfying its precondition (source-verified).
