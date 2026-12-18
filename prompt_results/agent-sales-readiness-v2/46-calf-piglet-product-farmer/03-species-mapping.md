# Stage 3 - Species mapping

**Question:** trace `speciesForLivestockProduct`; does an unmapped piglet id resolve, fall back to beef-calf, or silently no-op?

## What the docs say

- [[tool-plumbing#Livestock sales and processing]]: the mapping is engine-authoritative - it picks the herd species whose welfare prices a product; `NON_ANIMAL_LIVESTOCK_PRODUCTS` exempts honey because it comes from colonies, not head.
- [[livestock-systems#Weaning and young-stock sale]]: `weanedSaleProductId` maps eligible young stock to existing catalog products (`beef-calf`, `lamb`, `piglet`).

## What the code does

`speciesForLivestockProduct` is a closed `switch` with `default: return null` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:143-170`):

- `piglet` and `pork` -> `swine`
- `beef-calf` and `cull-cow` -> `beef_cow_calf`
- `weaned_lamb` -> `sheep`, `weaned_piglet` -> `swine` (no catalog rows carry these ids; dead branches)

There is **no fallback to beef-calf**: an unlisted id returns `null`.

`speciesIdsForLivestockProduct` (`:172-185`) expands two products for gate/welfare purposes: `cull-cow` -> `[dairy_cow, beef_cow_calf]` and `graded-carcass` -> `[feedlot, beef_cow_calf]`. Everything else uses the single primary species.

An unmapped *catalog* livestock product is refused rather than sold for nothing: `isMappedLivestockProduct` (`:193-203`) plus the check at `:537-546` returns `INVALID_SALE` with reason "catalogued livestock product has no source species mapping". Honey is the only explicit non-animal exemption.

At processing, `weanedSaleProductId` resolves the product from the species (`src/farmbench/engine/livestock-growth.ts:269-280`); for `swine` the role resolver is called with the species alone, so it always resolves `swine_finish` -> `piglet`, and the `swine_sow` guard at `:274` cannot fire for a sow-role herd (F10).

## Assessment

**Works:** `piglet` resolves to `swine`, `beef-calf` resolves to `beef_cow_calf`, and an unknown id is refused with a named code - never silently routed to beef-calf and never a cash-for-nothing sale.

**Broken or missing for an AI agent:**
- **Dairy is missing from the beef-calf reverse map.** The dairy animal's catalog products include `beef-calf`, but `speciesIdsForLivestockProduct('beef-calf')` returns only `['beef_cow_calf']`. `livestockProductGateBlock` therefore skips a dairy source herd's standstill/quarantine/clinical-sick gate and its welfare multiplier, even though the residue probe still follows lot lineage (`src/farmbench/engine/food-safety.ts:188-213`). `cull-cow` and `graded-carcass` already show the correct pattern. See F4.
- `weaned_lamb` / `weaned_piglet` are mapped but have no catalog product row; they are unreachable dead branches.
- The sow-role guard uses a species-only resolver instead of `livestockRoleForHerd({speciesId, sowHead, avgWeightKg, daysSinceBirth})` (`src/farmbench/engine/calibrated-livestock.ts:224-245`), so "a breeding sow is culled, never weaned" is not true in practice.

**Fix:** return `['dairy_cow','beef_cow_calf']` for `beef-calf` (and drop or catalog the `weaned_*` branches), and make `weanedSaleProductId` take herd facts (or the resolved role) from its callers.
