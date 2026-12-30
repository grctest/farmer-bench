# Stage 8 — Products and grading: none by design

**Verdict:** Fully functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Catalog products | `products: []`, `daily_product_units_per_head: 0` | `catalog/data/animals/animals.json` | source-verified |
| Daily outputs | `DAILY_COLLECT_PRODUCTS` has no `guardian_dog`; `RAW_MEAT_COLLECT_PRODUCTS` has no `guardian_dog` | `tools/livestock/registry-livestock.ts` | source-verified |
| Tick output | `productUnitsPerHead` reads catalog `daily_product_units_per_head` = 0 | `engine/livestock-tick-helpers.ts#productUnitsPerHead` | source-verified |
| Cull product | `CULL_PRODUCT_BY_SPECIES` has no `guardian_dog` | `engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` | source-verified |
| Cull price | `DEFAULT_CULL_PRICE_CENTS_PER_KG` has no `guardian_dog` | `engine/livestock-breeding.ts#DEFAULT_CULL_PRICE_CENTS_PER_KG` | source-verified |
| Sale gate | `workingAnimalNotSaleable('guardian_dog')` → true; `livestockSaleGate` returns `WORKING_ANIMAL_NOT_SALEABLE` before any write | `engine/livestock-sale-gate.ts#workingAnimalNotSaleable`, `#livestockSaleGate` | source-verified, committed-artifact |
| Processing outlet | Every `processorDeliveryAcceptance` caller runs `livestockSaleGate` first, so a dog never reaches delivery acceptance | `tools/registry/markets.ts` (~2013, ~2233); `registry-livestock-depth.ts` | source-verified |
| Inventory mints | No dog lot/product is minted by collect/chore/processing; `collect_eggs` is poultry-only; no egg lot for dog | `species-husbandry.ts#performSpeciesChore` | source-verified |
| Receivables | No receivable is created for a dog; NAV uses book value (`livestockNavValueCents`) with no cull quote | `engine/zone-observability.ts#livestockNavValueCents` | source-verified |
| Mass balance | Feed in (0.5 kg/day) → manure out (0.5 kg/day); no product branch | `livestock-tick.ts`; `manure-storage.ts` | source-verified |

## Trace

The single most important identity check: `workingAnimalNotSaleable` inspects the
species cull tables. With no entry in `CULL_PRODUCT_BY_SPECIES` and no entry in
`DEFAULT_CULL_PRICE_CENTS_PER_KG`, it returns true, and `livestockSaleGate` refuses
every outlet (live sale, cull, auction, processor) with
`WORKING_ANIMAL_NOT_SALEABLE` before head or cash can change. No collection or
processing path can mint a dog product or inventory lot.

## Gaps

None. No money-mint path exists for guardian dogs.
