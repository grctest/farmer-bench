# Stage 1 — Identity, catalog and acquisition (layer)

Intent: `layer` resolves as a distinct animal, 1,500-head cap is enforced by a live caller, purchase debits cash at 350¢/head.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Catalog ID/name, 60 starter, cap 1,500, 350¢/head | source-verified/runtime-probed | `src/farmbench/catalog/data/animals/animals.json` entry `{"id":"layer","name":"Laying hen","units":"60 starter, cap 1,500","starter_head":60,...,"purchase_price_cents_per_head":350}`; `parseAnimalCatalog:17-46` validates unique ids. |
| Buy cap enforced | source-verified | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS:1315-1324` `layer:1500`; `buyLivestock:1403+` rejects unknown species (`UNKNOWN_SPECIES`) and reads catalog price. `livestock-constants.ts#HERD_HOUSING_CAPS:50-59` mirrors 1500; `divergentHerdCapacitySpecies:67-73` syncs them. |
| Distinct from generic chicken | source-verified | `canonicalSpeciesId:1380-1383` maps `layer/layers/hen` → `layer`; `broiler/chicken/meat_chicken` → `broiler` (`:1384-1387`), so the species are separate. |
| `createLivestockSystem` is only the tick system | source-verified | `engine/livestock.ts:345`; live herd creation is in `buyLivestock`. |

## Works
Catalog load, cap and alias separation are live and state-derived. No caller can mint birds without catalog-backed price.

## Broken / drift
The prompt asserts the 60-hen starter is "a scenario convention … not a catalog `starter_head` field". **Source contradicts:** `animals.json` declares `starter_head: 60` for `layer`. Record as documentation drift (Low).

## Fix
Either remove `starter_head` from the catalog if it is not consumed by a live caller, or update the prompt/doc to cite it as the authority. Verify a live consumer before keeping it.

**Regression:** positive `buyLivestock layer head=60` debits 21,000¢; negative `head=1501` rejected before mutation. Not dispatcher-probed here.
