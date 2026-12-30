# 02 — Product existence

Verify each documented wool, fish and carcass product is in the catalog and reachable by a public sale tool; a documented-but-missing product is a finding.

## Catalog facts (`source-verified`)

`src/farmbench/catalog/data/products/livestock.json` contains these animal products relevant to the lens:

| Product | Base price | Unit | Source herd species | Public sale route |
|---|---|---|---|---|
| `wool` | 113c | lb | sheep | `sell_product` → `sellLivestockProduct` |
| `lamb` | 180c | lb | sheep | `sell_product` (from `process_livestock`) |
| `pork` | 75c | lb | swine | `sell_product` (from `process_livestock` / `send_to_processing`) |
| `graded-carcass` | 210c | lb | feedlot | `sell_product` |
| `meat-chicken` | 130c | lb | broiler | `sell_product` |
| `cull-cow` | 140,000c | head | dairy_cow / beef_cow_calf | `sell_product` |
| `beef-calf` | 150,000c | head | beef_cow_calf | `sell_product` |
| `spent-hens` | 150c | head | layer | `sell_product` |
| `piglet` | 5,000c | head | swine | `sell_product` |

Animal catalog `products` arrays agree: `sheep: [lamb, wool, manure]`, `swine: [pork, piglet, manure]`, `feedlot: [graded-carcass, manure]`, `broiler: [meat-chicken, manure]`, `layer: [eggs, spent-hens, manure]`, `beef_cow_calf: [beef-calf, cull-cow, manure]`, `dairy_cow: [milk, beef-calf, cull-cow, manure]`.

**Fish is absent from the product catalog and the animal catalog.** It exists only as an aquaculture output (`speciesForLivestockProduct` has no `fish` case; `products/livestock.json` has no `fish` row; `animals.json` has no `fish` entry). `lat.md/marketing-channels.md:155-157` documents the separate provisional price authority (`fish-cents-per-lb = 500`) and `lat.md/livestock-systems.md:131` documents `sellFish` as the sole outlet.

## Seed-1 probe results (`runtime-probed`)

- `sell_product { product: "fish", quantity: 1 }` → **`NOT_FOUND`** (`rawCode: UNKNOWN_ID`), because `sellLivestockProduct` requires a catalog livestock product with a species mapping.
- `sell_fish { quantityLb }` settles fish lots and is the documented sole lawful outlet (`crop-animal-expansion.ts:684`).
- All catalogued animal products listed above are accepted by `sellLivestockProduct`; the unsaleable-by-species guard (`isMappedLivestockProduct`) rejects any catalogued livestock product without a source species.
- `get_fish_pond_status` (`economics`) publishes `gradeMultipliers: {A:1.1, B:1, C:0.85}` and the provisional price, so the fish lane is discoverable from the fish tools even though it is invisible to the catalog product list.

## Verdict

**Only partly satisfied.** Every documented carcass/wool product is catalogued and reachable via `sell_product`; **fish is catalog-absent** and unreachable through `sell_product`. The fish enterprise is reachable only if the agent already knows the five fish tools. Recommend either adding a `fish` catalog row (with a fish-by-species exemption like `honey_extracted`) or publishing the fish lane in a catalog/tool-discovery listing.

Evidence class: `source-verified` + `runtime-probed` (fixed seed `1`).
