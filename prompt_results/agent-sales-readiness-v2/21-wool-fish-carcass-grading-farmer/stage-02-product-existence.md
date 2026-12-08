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
catalog was read in the enhancement pass: `catalog/data/products/livestock.json` contains
wool (`:83-89`, 113 c/lb), pork (`:99`), graded-carcass (`:163`), lamb (`:211`) and
meat-chicken (`:227`). Fish has **no** catalog row - it is an explicitly out-of-catalog id
(`catalog/schemas.ts:343-348`) priced by `fishProvisionalPrice` (`catalog/provisional.ts:829`),
and `sellFish` never consults the catalog, so the missing row does not block the fish outlet.

## Verdict

Functional at the code level. Catalog membership is now confirmed for wool/carcass products
and documented as intentionally absent for fish.
