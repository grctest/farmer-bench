# Stage 3 - Species mapping

Question: trace `speciesForLivestockProduct`; does an unmapped piglet id resolve, fall back to beef-calf, or silently no-op?

## What works

- `speciesForLivestockProduct` is an explicit switch (`src/farmbench/tools/livestock/registry-livestock-sales.ts:128-155`): `piglet -> swine`, `beef-calf -> beef_cow_calf`, `lamb/wool/weaned_lamb -> sheep`, `pork/weaned_piglet -> swine`, `milk -> dairy_cow`, `eggs/spent-hens -> layer`, `graded-carcass -> feedlot`, `meat-chicken -> broiler`. Unknown ids return `null`; there is no silent fallback to another species.
- The sale fails closed for an unmapped catalog product: `isMappedLivestockProduct` (`registry-livestock-sales.ts:183-188`) and the `INVALID_SALE` guard in `sellLivestockProduct` (`registry-livestock-sales.ts:538-547`); `honey_extracted` is the only explicit non-animal exemption (`NON_ANIMAL_LIVESTOCK_PRODUCTS`, 178-180).
- The forward mapping used at weaning is `weanedSaleProductId` (`src/farmbench/engine/livestock-growth.ts:242-254`): beef and dairy -> `beef-calf`, sheep -> `lamb`, swine -> `piglet`.
- Piglet is symmetric: `swine -> piglet -> swine`.

## What is broken or missing

- **The reverse map is not the inverse of the forward map for `beef-calf`.** `weanedSaleProductId('dairy_cow')` returns `beef-calf`, but `speciesForLivestockProduct('beef-calf')` returns only `beef_cow_calf`, and `speciesIdsForLivestockProduct` (`registry-livestock-sales.ts:157-170`) adds a second species only for `cull-cow` and `graded-carcass`. A beef-calf lot processed from a dairy herd therefore resolves welfare and gate lookups against the beef herd only. See FB-46-01.

## Fix

Derive `speciesIdsForLivestockProduct` from the forward map (include every species whose `weanedSaleProductId` equals the product), or add `dairy_cow` to the `beef-calf` case, mirroring `cull-cow`.
