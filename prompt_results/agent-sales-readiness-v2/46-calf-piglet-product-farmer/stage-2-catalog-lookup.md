# Stage 2 — Catalog lookup

Both young-stock product rows now exist; the earlier "no piglet row" finding is resolved.

**Verified `[SV]`.** `src/farmbench/catalog/data/products/livestock.json:115-129` defines `beef-calf` at 150000 cents/head with supplier `breeding_stock`; `:131-145` defines `piglet` at 5000 cents/head, also `breeding_stock`, with the note "Provisional weaned piglet; young-stock sale counterpart to beef-calf". Both are category `livestock` with `provenance.source:'estimate'`, `confidence:'low'`, so they pass catalog validation as provisional values.

**Reachability `[RP]`.** `sell_product product='beef-calf'` returned `INSUFFICIENT_INVENTORY` with `availableQuantity:0` — the product is recognized and priced, but the agent must first mint a lot through `process_livestock` (a beef-cow-calf herd at wean eligibility). `sell_product product='piglet'` returned `INVALID_SALE` (stage 3).

**Fix.** None for coverage itself; see species-mapping fix for the sellable half.
