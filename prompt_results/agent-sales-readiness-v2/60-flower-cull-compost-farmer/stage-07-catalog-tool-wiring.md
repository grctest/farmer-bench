# Stage 7 - Catalog and tool wiring: is there a flower-cull product and compost feedstock record?

## Probe

Command (not run in this source-only batch): seed 1, `get_market_channels`, `get_inventory`, and `manage_manure` on a flower-cull lot. Seed 1. No observed result is claimed.

## Source inspected

- Catalog products: `catalog/data/products/` has seed, crop protection, feed, bedding, etc.; no flower-cull product. `market-channels.ts` and flower code reference the cull grade, not a cull product.
- Markets: `catalog/data/markets/markets.json:118-133` defines `flower_cull` (direct, cut_flowers/sunflower_flowers, -60%, 900 bunches/day, afternoon, accepted cull only). No TypeScript file references `flower_cull` (grep across `src/farmbench` returns nothing), so it is catalog-only data consumed generically by `sell_direct`.
- Disposal tools: `donate` and `sell_direct` forced-sale path reach `disposeFlowerLot`; `manage_manure` is the compost route but does not accept flower lots.
- Compost feedstock record: `CompostWindrowRecord` stores `feedstockSpeciesId` from `dominantManureSpecies` (`manure-storage.ts:896`), i.e. a manure species, with no flower-cull record type.

## Assessment

The cull branch is partly dead data: the cull channel exists only in `markets.json` and conflicts with the unsound gate (Stage 3), and there is no flower-cull product or compost feedstock record. The nearest verified owner for disposal is `flower-enterprise.ts#disposeFlowerLot`, and for compost `manure-storage.ts#buildCompostPile`. Fix: add a flower-cull catalog product (category `byproduct`, unit `bunch`) so cull lots have a stable id, and extend the compost feedstock source as in Stage 4.

Runtime: not re-probed.
