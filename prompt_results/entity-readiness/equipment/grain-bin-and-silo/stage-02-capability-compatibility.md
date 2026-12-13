# Stage 2 - Capability and compatibility

Verdict: **Partially functional** (source-verified). Findings **GB-04**, **GB-05** (High).

## Claim under test

A hopper bin and a silo are not interchangeable; `storageCapacityAvailable` reads the persisted 1,000 bu and refuses overfill; a lot can only be placed in a structure that accepts that grain and moisture; `binEntryAllowed` gates physical entry; bin and silo are distinct in `StructureState` so a silo's heating is not silently applied to a hopper bin; a caller cannot choose a capacity or structure id the state does not own.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Capacity | `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` 775-780; `store_grain` (`registry/storage.ts` 2402+) checks `occupiedBu` vs `structure.capacity` and refuses with `UNSAFE_STORAGE` + shortfall; transfer re-homes only with room | source-verified |
| Grain profile | `store_grain` resolves the handling profile, refuses `GRAIN_HANDLING_PROFILE_UNAVAILABLE`/`NON_GRAIN_STORAGE_PROFILE`, requires `capacityUnit === 'bu'` | source-verified |
| Entry safety | `src/farmbench/engine/drying.ts#binEntryAllowed` 1865-1884 (O2 < 19.5, crusted, no harness, no standby observer) consumed by `enter_bin` -> `performBinEntry` (`engine/bin-entry.ts` 305+); standby observer must be an available hired worker (`assignBinObserver`, storage.ts 1048-1105) | source-verified |
| Persisted structure | `store_grain` rejects unknown lot/structure and reads `state.structures` (never a caller capacity) | source-verified |
| Heating | `siloHeatingRisk` (`storage-logistics.ts` 1050-1078) is applied to every stored wet lot in `src/farmbench/engine/market-system.ts` 680-710, with an oilseed variant | source-verified |

## GB-05 (High): the silo is a paper asset with no storage capacity

`state.structures` contains only the hopper bin (scenario.ts 119-160); there is no `silo` StructureState anywhere in `src/`, and `store_grain` refuses any structure whose `capacityUnit !== 'bu'`. The `silo` infrastructure asset (scenario.ts 200) has condition, an inspection due day and a failure flag, but no bushels can ever be stored in it, so "bin vs silo capacity, aeration, unloading and heating risk differ" cannot be exercised - the storage complex is one hopper bin plus a non-storage asset. The same is true of the `grain_bin` asset: it is not the hopper bin (see GB-04).

Fix: give the silo a real `StructureState` (capacity in bu, linked `infrastructureAssetId: 'silo'`) or explicitly document that the silo is a non-storage asset and remove it from the storage-complex scope. Positive regression: a lot stored in the silo is gated by the silo's capacity and heating profile. Negative: storing into the hopper bin does not consume silo capacity.

## GB-04 (High): the opening bin is not linked to its failure assets

`StructureState.infrastructureAssetId` is optional and the opening `grain_bin_hopper` has none (scenario.ts 136-144). `failedStorageSpoilageFactor(state, structureId)` (`infrastructure-assets.ts` 1205-1233) falls back to `assetId = structureId` when unlinked, so it looks for an asset named `grain_bin_hopper` - which does not exist. `grain_bin` and `silo` assets can fail, but their failure never raises spoilage for lots in the hopper bin, and `store_grain`'s `STRUCTURE_FAILED` refusal (storage.ts 2425-2436) never fires for it.

Fix: link the opening hopper bin to the `grain_bin` asset (`infrastructureAssetId: 'grain_bin'`) or key the fallback by asset kind and structure capacity; keep the explicit failure refusal in `store_grain`. Positive regression: a failed `grain_bin` asset raises the Night multiplier to 1.25 and refuses new stores into the hopper bin. Negative: a healthy asset leaves the multiplier at 1.

## Notes

- `binEntryAllowed` is correctly wired to entry, and its rejection reasons are specific and non-destructive.
- Caller-supplied capacity is ignored: `build_structure` bounds `capacityBu` but the store path reads persisted `structure.capacity`.
