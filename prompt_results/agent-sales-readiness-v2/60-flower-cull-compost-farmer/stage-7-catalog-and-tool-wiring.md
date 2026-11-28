# Stage 7: Catalog and tool wiring — The flower-cull-compost farmer

**Stage verdict: dead-missing.** There is no flower-cull product or compost feedstock record; the nearest owners are the existing `cut_flowers` lot seam and the manure/compost path.

## Intent from the design docs
`lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` describes product records; `lat.md/flowers.md#Ornamental flower enterprise#Markets and settlement` names the flower sale seam.

## What the current source actually does
- **source-verified:** `markets.json` has no cull outlet after the d65e9624e removal; `src/farmbench/catalog/schemas.ts:68` defines `FLOWER_CROP_IDS = ["cut_flowers","sunflower_flowers"]`, and `src/farmbench/engine/flower-contract.ts#isFlowerLot` identifies lots by product id or ornamental handling class.
- **source-verified:** `src/farmbench/engine/manure-storage.ts#buildCompostPile` is the nearest compost owner; no flower-cull feedstock source is wired (F-02).
- **runtime-probed:** cull lots were injected as `productId:"cut_flowers"`, `grade:"cull"`, `handlingClass:"ornamental"` and were refused by sale and donation; no dedicated cull product is needed for the boundary to hold.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60b.ts`
- Seed: `1`
- Observed ledger delta: cash 0; no cull product or compost feedstock record
- Source symbols inspected: `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`, `src/farmbench/engine/flower-contract.ts#isFlowerLot`, `src/farmbench/engine/manure-storage.ts#buildCompostPile`, `src/farmbench/catalog/data/markets/markets.json`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
