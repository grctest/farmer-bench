# Stage 5 - Operation and capacity

Verdict: **Fully functional** (source-verified).

## Claim under test

Loading, curing, holding and drawing conserve weight across the year. `rootQuantityCwt`/`rootOccupancyCwt` change by integer amounts on fill/draw, overflow and capacity refuse overfill with a specific code, the 1-12% per-30-day loss removes real cwt at Night, loading labour binds, a draw is idempotent, and a rejected operation rolls back.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Fill | `store_root_crop` (storage.ts 2793+): capacity in cwt, `CAPACITY_EXCEEDED` with shortfall + bushel-equivalent overflow; no partial write on refusal | source-verified |
| Occupancy | `rootOccupancyCwt` 261-280 sums only root units, excluding the in-flight lot | source-verified |
| Night loss | `advanceStoredCropQuality` reduces `quantity` and `valueCents` by `keep = (1-target)/(1-previous)` (crop-quality.ts 1470-1540); sugar-beet sucrose/tare regrade in the same pass | source-verified |
| Weight conservation | `quantity * keep` rounded once per Night, with `storageLossPct` persisted as the accounted share, so the next Night cannot double-charge the same loss | source-verified |
| Labour | Build charges 4 owner hours; store/configure are tool actions; loading through work orders binds scheduler capacity (`lat.md/scheduler.md#Capacity`) | source-verified |
| Draw | Sale/haul path decrements the same lot; `move` re-homes within capacity | source-verified |
| Idempotency | Storing an already-stored lot in the same structure completes quality without a second move (storage.ts 2910-2930) | source-verified |
| Rollback | Every refusal returns the original `state` (or `workingState` unchanged after a failed auto-create is rolled into the refusal) | source-verified |

## Notes

- The auto-create path is capacity-priced: a load with no fitting structure creates one at 2x the lot size and charges cash plus owner hours.
- Draws and sales remove quantity from the same persisted lot; no second ledger of cwt exists.
