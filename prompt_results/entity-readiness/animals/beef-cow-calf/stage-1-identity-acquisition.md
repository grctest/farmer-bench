# Stage 1 — Identity and acquisition

Verdict: works. Evidence: source-verified.

`parseAnimalCatalog:17-46` loads `beef_cow_calf` / "Beef cow-calf" from `catalog/data/animals/animals.json`: `units:"6-40"`, `purchase_price_cents_per_head:150000`, housing pasture + hay barn, cycle 283 d gestation, products beef-calf/cull-cow/manure. `buyLivestock` (`registry-livestock-sales.ts:1403+`) canonicalizes `beef`/`cow`/`beef_cow_calf` (`canonicalSpeciesId:1368-1372`), enforces `HERD_MIN_CAPACITY_CAPS.beef_cow_calf = 6` (`BATCH_BELOW_MINIMUM`) and `HERD_CAPACITY_CAPS = 40` (`HOUSING_CAP_EXCEEDED`), rejects unfunded purchases (`INSUFFICIENT_FUNDS`), and posts cash/inventory. It is distinct from `feedlot` and `dairy_cow`; `createLivestockSystem` is only the tick system.
