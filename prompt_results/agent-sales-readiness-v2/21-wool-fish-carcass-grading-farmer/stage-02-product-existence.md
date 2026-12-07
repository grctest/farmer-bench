# Stage 2 - Product existence

Verify each documented product is catalogued and reachable by a public sale tool.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Wool is a sheep product | `sheep: ['wool']` | `src/farmbench/tools/livestock/registry-livestock.ts:428` | source-verified |
| Wool sale route | `case 'wool':` in product mapping | `src/farmbench/tools/livestock/registry-livestock-sales.ts:125` | source-verified |
| Wool lot creation | `productId: 'wool'`, unit `lb`, grade | `src/farmbench/engine/animal-enterprises.ts:304-314` | source-verified |
| Fish is a product | `productId: 'fish'`, unit `lb` | `src/farmbench/engine/animal-enterprises.ts:1390-1398` | source-verified |
| Fish sale outlet | `sellFish` - "sole lawful fish outlet" | `src/farmbench/engine/animal-enterprises.ts:1573-1639` | source-verified |
| Carcass sale route | graded carcass / pork / broiler / lamb payouts | `src/farmbench/tools/registry/markets.ts:1572-1610` | source-verified |

## Trace

Every documented animal product has a handler-level mapping and a public sale route. The
catalog bundle JSON itself was not independently read in this environment, so catalog
membership is inferred from the handler's `product.category === 'livestock'` guard
(`registry-livestock-sales.ts:448-453`), which would reject an uncatalogued id.

## Verdict

Functional at the code level. Catalog-side membership is **not re-verified** (no catalog read).
