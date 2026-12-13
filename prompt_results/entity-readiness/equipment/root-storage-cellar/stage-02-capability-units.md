# Stage 2 - Capability and compatibility

Verdict: **Fully functional** (source-verified; RC-07 notes a rounding edge).

## Claim under test

A root cellar holds tubers and roots, not grain: cwt/t/short_ton units and `rootQuantityCwt`/`rootOccupancyCwt`, with `storageOverflowBu` as a bushel-denominated overflow signal. Conversions are integer-safe and consistent; a potato or sugar-beet lot is accepted while a grain lot is refused by a live gate; capacity is persisted and read by the fill path; a caller weight cannot bypass capacity; crop scope is observable.

## Trace

| Claim | Evidence | Class |
|---|---|---|
| Unit conversions | `src/farmbench/engine/storage-logistics.ts` 136-160: `CWT_PER_TONNE = 22.046226`, `CWT_PER_SHORT_TON = 20`, `rootQuantityCwt`, `rootQuantityFromCwt`, `isRootWeightUnit` | source-verified |
| Occupancy | `#rootOccupancyCwt` 261-280 counts only root weight units in the structure, excluding the in-flight lot | source-verified |
| Root-only gate | `store_root_crop` (storage.ts 2793+): `NON_ROOT_CROP` unless the handling profile is `root` (and the crop carries the root flag), `INVALID_ROOT_UNIT` unless cwt/t/short_ton | source-verified |
| Capacity | Same handler: `capacityCwt = rootQuantityCwt(structure.capacity, capacityUnit)`; `occupiedCwt + lotCwt > capacityCwt` -> `CAPACITY_EXCEEDED` with `storageOverflowBu(rootCwtToBuEquivalent(...))` and `overflowBasis: derived bushel-equivalent at 60 lb/bu` | source-verified |
| Persisted capacity | Read from `state.structures`; caller supplies no capacity to the load path | source-verified |
| Unit match | Structure `capacityUnit` must equal the lot unit (`INVALID_ROOT_UNIT` otherwise) | source-verified |
| Observable | `StorageObservation` (`src/farmbench/engine/observe.ts` 1569-1630) publishes structure capacity/used/free and lot unit, moisture, holding temp/RH, curing days, storability | source-verified |

## RC-07 (Low): floating cwt conversion at an exact-capacity boundary

`rootQuantityCwt(q, 't') = q * 22.046226` is a float; capacity and occupancy are compared with `>` and no rounding or epsilon. A store whose capacity is set in tonnes and filled exactly to capacity by tonne-denominated lots can compare as over capacity by a floating-point ulp, or accept a tiny overfill depending on the summation order.

Fix: compare in a single integer basis (e.g. round cwt to 1e-3 with an explicit tolerance) or store capacity and lot weight in a fixed integer unit. Positive regression: an exactly-full silo/root store accepts the last lot. Negative: capacity + 0.01 cwt is refused.

## Notes

- Grain is refused by two independent gates (crop profile and unit), not silently converted.
- `storageOverflowBu` is an advisory signal in the rejection payload; the binding comparison is in cwt, as documented.
