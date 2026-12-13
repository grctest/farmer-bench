# Stage 2 - Capability and compatibility

Verdict: **Fully functional** (source-verified; the controller's dryer dependency is GD-06).

## Claim under test

The dryer accepts wet grain lots, not roots or livestock products, and hands dried grain back to a bin or buyer. The gate accepts only lots above `safeStorageMoisture`, refuses an already-dry lot or a different crop type with a specific code, and `storageCapacityAvailable`/`binEntryAllowed` gate the destination. The controller automates only a supported batch, and `storageToolEntries` exposes the handoff.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Grain-only | `dry_batch` (`storage.ts` 1172-1183): `NON_GRAIN_LOT` unless `lot.unit === 'bu'`; `GRAIN_HANDLING_PROFILE_UNAVAILABLE` otherwise | source-verified |
| Already dry | `ALREADY_DRY` when `moisturePct <= targetMoisturePct` (1232-1245) | source-verified |
| Target moisture | `targetMoisturePct` from the catalog profile `safe_storage_moisture_pct.min` unless supplied; `safeStorageMoisture(target, profile.max)` gates a destination | source-verified |
| Destination capacity | `storageCapacityAvailable(used - own, destination.capacity)`; `UNSAFE_STORAGE` for missing/wrong-unit/full/unsafe destination with `redirect: ['store_grain']` (1266-1300) | source-verified |
| Bin entry | `enter_bin`/`binEntryAllowed` is the human-entry gate (O2, crust, harness, observer), not the lot intake gate | source-verified |
| Storage handoff | `storageToolEntries` exposes `store_grain`, `manage_storage` (dry_batch/aerate/enter_bin/...), `store_root_crop`, `configure_root_store` | source-verified |
| Controller support | `autoGrainDrying` checks `state.dryer` and service state, bounds the Night window, and settles through `planDryerBatch` | source-verified |

## Notes

- A root or livestock lot is refused by unit/profile, never silently converted into bushels.
- No runtime batch was probed.
