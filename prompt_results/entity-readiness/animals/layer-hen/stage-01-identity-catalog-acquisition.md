# Stage 1 — Identity, catalog and acquisition

Verdict: works. Evidence: source-verified.

`parseAnimalCatalog:17-46` rejects duplicate ids and references; `catalog/data/animals/animals.json` defines `layer` / "Laying hen", `units:"60 starter, cap 1,500"`, `purchase_price_cents_per_head:350`, feed `layer-ration`, products eggs/spent-hens/manure. The catalog is loaded by `loadAnimalCatalog:9-14`.

`buyLivestock` (`tools/livestock/registry-livestock-sales.ts:1403-1600+`) canonicalizes `layer|layers|hen` → `layer` (`canonicalSpeciesId:1380-1383`), rejects unknown species, non-integer/≤0 head, enforces `HERD_CAPACITY_CAPS.layer = 1500` before any mutation (`1472-1485`), checks house headroom, prices at 350¢/head, rejects insufficient cash with `INSUFFICIENT_FUNDS`, and posts cash/inventory through the shared ledger. `createLivestockSystem` is only the tick system; `buyLivestock` creates the herd.

The 60-head starter is this prompt's scenario convention; `starter_head:60` is catalog data now exposed via `get_livestock_guide` (`tools/livestock/livestock.ts:50`) — the stale "no consumer" finding is fixed.
