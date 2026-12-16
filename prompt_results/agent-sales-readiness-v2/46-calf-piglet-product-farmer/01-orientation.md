# Stage 1 — Orientation

Question: does `buildObservation` surface saleable young-stock animals and their catalog product ids?

## What works

- **source-verified** Herd readouts expose species, head, average weight, condition, welfare band and product units (`lat.md/livestock.md:29`); inventory lots expose product id and quantity.
- **source-verified** The catalog product list is readable through the input/market read tools and `get_specialty_terms`-style catalog reads; `beef-calf` and `piglet` are catalogued products.
- **source-verified** The livestock product sale is `sell_product`/`sellLivestockProduct`, which resolves a product id from the catalog and refuses unknown ids (`registry-livestock-sales.ts:516-531`).

## What is missing for an agent

- **source-verified** Observation does not say which live herd can produce which sellable product id; the `speciesForLivestockProduct` mapping is engine-internal. An agent must know that `piglet` comes from swine.
- **source-verified** The young-stock product lots are only visible after they exist in inventory; there is no "saleable young stock" observation row.

Fix: publish the product→species map and current saleable young-stock lots in the livestock readout.
