# Stage 3 — Species mapping

Question: trace `speciesForLivestockProduct`; does an unmapped piglet id resolve, fall back to
beef-calf, or silently no-op?

## What works

- **source-verified** `speciesForLivestockProduct` (`registry-livestock-sales.ts:128-155`) is a closed switch: `piglet` and `pork` → `swine`, `beef-calf` and `cull-cow` → `beef_cow_calf`, `eggs`/`spent-hens` → `layer`, `milk` → `dairy_cow`, `wool`/`lamb`/`weaned_lamb` → `sheep`, `graded-carcass` → `feedlot`, `meat-chicken` → `broiler`, `weaned_piglet` → `swine`.
- **source-verified** An unmapped id returns `null`, and the sale refuses with `INVALID_SALE` and `reason: 'catalogued livestock product has no source species mapping'` (`:522-531`) - it does not fall back to beef-calf and does not no-op.
- **source-verified** `speciesIdsForLivestockProduct` adds multi-species cases for `cull-cow` (dairy + beef) and `graded-carcass` (feedlot + beef) (`:157-170`).
- **source-verified** The direct channel uses the same mapping to decide whether a crop id is a livestock product (`market-channels.ts:539`).

## What is broken

- **source-verified** The mapping is hard-coded, not derived from the catalog's species metadata; adding a catalog product without a switch case yields a refusal (safe) but is a maintenance trap.

Fix: derive the species from the product catalog row (or validate at catalog load that every livestock product has a mapping).
