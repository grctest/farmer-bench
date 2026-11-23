# Stage 3 — Species mapping

`speciesForLivestockProduct` maps a product id to the herd species whose welfare/quarantine gates and head-removal logic apply. It is a hand-maintained nine-case switch that correctly maps `beef-calf → beef_cow_calf` and `pork → swine`, but has **no `piglet` case** and defaults to `null` for any unknown id. A piglet sale does not silently misroute to the beef-calf row (the catalog lookup rejects it first), but unmapped *catalogued* products can settle cash while removing no animal at all.

## What works

- `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:64-86`) exhaustively handles the nine live livestock products: eggs/spent-hens → layer, milk → dairy_cow, wool/lamb → sheep, pork → swine, beef-calf/cull-cow → beef_cow_calf, graded-carcass → feedlot, meat-chicken → broiler. `beef-calf` and `pork` map to the correct species for this persona.
- `speciesIdsForLivestockProduct` (`:88-101`) extends two products to multi-species (`cull-cow` → dairy_cow + beef_cow_calf; `graded-carcass` → feedlot + beef_cow_calf) and delegates everything else to the primary mapping.
- Live caller chain verified: `:97` (inside `speciesIdsForLivestockProduct`), `:686` (head-removal target during sale), `src/farmbench/tools/registry/market-channels.ts:254` (classifies a direct-channel crop as a livestock product) and re-export from `src/farmbench/tools/livestock/registry-livestock.ts:1465`. The mapping is therefore on both the spot sale and direct-channel paths, not dead.
- `food-safety.ts` carries a parallel product→species traceability map (`src/farmbench/engine/food-safety.ts:17,22,36`) covering `pork` and `beef-calf`, so both live products can pass residue/traceability checks.

## What is broken or missing for an AI agent

- **F-01/F-03 — no piglet case.** `speciesForLivestockProduct('piglet')` falls to `default: null` (`registry-livestock-sales.ts:83-85`), and `speciesIdsForLivestockProduct('piglet')` returns `[]` (`:96-99`). In practice `sellLivestockProduct` rejects the unknown product at `:172-177` before the species lookup, so the observed result is `UNKNOWN_ID`, not a silent no-op or a beef-calf misroute. The suspected misroute is **not** present; the coverage gap is.
- **Hand-maintained mapping is not exhaustive over catalogued products.** `manure`, `hatchery-chick` and `semen-straw` are category `livestock` in `livestock.json:37-65,179-193` but absent from the switch. For such a product, `sellLivestockProduct` still computes a catalog-derived `revenueCents` and posts cash (`registry-livestock-sales.ts:585-591,724-777`), while `productSpecies === null` forces `herdIndex = -1` and `headRemoved = 0` (`:686-694`) — a real silent no-op at the animal layer. Any future `piglet` row added to the catalog without a matching switch case would inherit this behaviour.
- **`market-channels.ts` classification would misroute an unmapped product.** `livestockProduct = speciesForLivestockProduct(crop) !== null` (`market-channels.ts:254`) controls whether a direct channel accepts a livestock product without listing its id (`:255-270`) and whether the lot is delegated to `sellLivestockProduct` (`:366-383`). A catalogued-but-unmapped young-stock product would be treated as a crop id and fail channel acceptance rather than get a clear "unmapped species" error.

## How to fix

- Add explicit `piglet → swine` cases to `speciesForLivestockProduct` and `speciesIdsForLivestockProduct` (`registry-livestock-sales.ts:64-101`) alongside the catalog row from Stage 2.
- Derive the mapping from the catalog/animals data (`animal.products`) instead of a hand-written switch, and add an invariant that every category-`livestock` product either maps to a species or is explicitly marked non-animal (e.g., `manure`), so a catalogued product can never settle cash with zero animal effect.
- Emit a `VALIDATION_ERROR` naming the unmapped product when `speciesForLivestockProduct` returns null for a saleable livestock product, instead of silently skipping head removal.

## Evidence

Source-verified: `registry-livestock-sales.ts:64-101,172-177,254,686-694,724-777`; `market-channels.ts:254-270,366-383`; `registry-livestock.ts:1465`; `food-safety.ts:17,22,36`; `livestock.json:37-65,179-193`. Seed-1 probe: `sell_product piglet` → `UNKNOWN_ID` (catalog check precedes species mapping); `process_livestock beef-calf` then `sell_product beef-calf` settled cash with `speciesForLivestockProduct('beef-calf')='beef_cow_calf'`. See folder README.
