# Stage 1 — Identity, catalog and acquisition

Verdict: works. Evidence: source-verified.

`parseAnimalCatalog:17-46` loads the single animals catalog; `broiler` / "Broiler" declares `units:"300-2,500/batch"`, `purchase_price_cents_per_head:400`, feed starter/grower/finisher, cycle ~9 wk, products meat-chicken/manure. `buyLivestock` (`registry-livestock-sales.ts:1403+`) canonicalizes broiler/chicken/meat_chicken (`canonicalSpeciesId:1384-1387`), enforces `HERD_MIN_CAPACITY_CAPS.broiler = 300` with `BATCH_BELOW_MINIMUM` (`:1429-1441`) and `HERD_CAPACITY_CAPS.broiler = 2500` with `HOUSING_CAP_EXCEEDED` (`:1458-1485`), rejects unfunded purchases with `INSUFFICIENT_FUNDS` (`:1575-1581`), and posts cash/inventory/ledger. `createLivestockSystem` is only the tick system. The tool is provider-visible in the livestock domain.
