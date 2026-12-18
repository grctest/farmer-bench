# Stage 4 - Growing-crop block

- **Status: partial.** A whole-field growing stand is refused explicitly. An equivalent stand on a management zone is not seen: the sale succeeds and the crop is destroyed with the field.
- Evidence: **source** + **probe** (`--seed 1`).

## Symbols and paths

- `src/farmbench/tools/registry/leases.ts#standBlocksLandSale` (:259-264) - reads only `field.cropStand`; returns true unless `stage === 'failed'` or `valuation.kind === 'perennial'`.
- `sell_land` clearing-stand check (:1090-1116) - `state.fields.find(field => field.parcelId === parcelId && field.cropStand !== undefined && standBlocksLandSale(field.cropStand))`.
- `src/farmbench/engine/crop-zones.ts#plantZone` writes `zone.cropStand` (:581); zone stands are the realism path (`spatial-realism#Field zones`, `state/realism-contracts.ts#ZoneState`).
- Rejection code: `CROP_STAND_BLOCKS_SALE` registered in `src/farmbench/tools/tool-codes.ts` (:202, :747); response is `PRECONDITION_FAILED` with `enablingTool: terminate_crop` and `alternativeEnablingTool: harvest_field` (both registered tools).

## What works (probe)

- Whole-field stand injected on `F-002`, then `sell_land`: `PRECONDITION_FAILED`, `reason: 'a growing crop stand occupies the parcel'`, `rejectionCode: 'CROP_STAND_BLOCKS_SALE'`, `enablingTool: 'terminate_crop'`, `alternativeEnablingTool: 'harvest_field'`, with the field id and crop id. Fields left: 2. This is an explicit refusal, not a silent skip.
- A failed stand or a perennial valuation is deliberately allowed through (:263); the result then lists `clearedStands` for transparency (:1118-1127).

## What is broken

1. **Zoned stands bypass the block.** Probe, same seed, same parcel, same stand shape, placed on `zones[0].cropStand` instead of the field: `sell_land` returned `OK`, `netCashCents 6,297,480`, fields left 1, zone stands left 0. The parcel was sold and the growing crop vanished with the field. Since `plant_field` accepts `zoneId`/`zones[]` as a first-class scope (`crop-operations#Zone scope`), this is a normal agent action, not a contrived state.
2. **Zone-level `cropId` without a stand is also missed.** Some zone records carry `cropId` without `cropStand` (`crop-zones.ts:255` reads `zone.cropStand?.cropId ?? zone.cropId`); the sale check reads neither.
3. **The observation never discloses the block.** `assetSales.parcels` publishes a quote and `enablingTool: 'sell_land'` but no `blockedByCropStand`/`blockingCode` (observe-views.ts:1856-1879), so an agent sees a sale quote for a parcel that `sell_land` will refuse - and, per stage 1, the slice is usually pruned anyway.
4. **Related sales under a stand are inconsistent.** `sell_land` ignores perennial stands (allowed), but removing the field removes the inline block while its structure stays; the block's supported exit is `remove_perennial_block`, which now cannot find the field.

## Fix

- Replace the field-only check with a helper over `field.cropStand` plus every `field.zones[].cropStand` (and zone `cropId`), returning the blocking field/zone and the same `CROP_STAND_BLOCKS_SALE` payload. For a zoned stand, name the per-zone termination/harvest path and the zone ids.
- Include zoned and perennial stands in `clearedStands` with a `blocking` flag so the ticket reconciles.
- Publish the block state beside the parcel quote in `buildSalesObservationSlices`, using the same helper.
- For perennial stands, either refuse with `remove_perennial_block` or clear the block structure atomically when the land is sold.
