# Stage 1 — Identity, catalog and acquisition

Verdict: partial. Evidence: source-verified.

`parseAnimalCatalog:17-46` loads `feedlot` / "Feedlot" from `catalog/data/animals/animals.json`: `units:"0-60"`, `purchase_price_cents_per_head:120000`, feed cattle-grain/hay/silage, products graded-carcass/manure. The calibrated alias `beef_feedlot` is resolved by `canonicalSpeciesId:1373-1376` on the buy/tool path and exists as a separate calibrated species key (`calibrated-livestock.ts:27,52-57`), not by the catalog loader (FF-F1).

`buyLivestock:1403+` enforces `HERD_CAPACITY_CAPS.feedlot = 60`, derives placement age from `FEEDLOT_PURCHASE_WEIGHT_KG = 380` and wean floor (`:1537-1547`), rejects unfunded purchases, binds an optional `facilityId`, and posts cash/inventory. `createLivestockSystem` is only the tick system.
