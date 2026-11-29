# Stage 1 — Identity, catalog and acquisition

**Verdict: fully functional (source-verified).** `broiler` is distinct from `layer` and batch caps are enforced by live callers.

| Claim | Evidence | Source |
|---|---|---|
| Catalog loads `broiler` | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 300–2,500 batch | source-verified | `registry-livestock-sales.ts:1316` (cap), `:1333` (min), `buyLivestock:1430,1459` |
| 400¢/head debit + inventory | source-verified | `buyLivestock` ledger/inventory writes |
| Provider-visible livestock tool | source-verified | livestock domain registry entries |

`createLivestockSystem` is only the tick system; `buyLivestock` instantiates the herd. Out-of-range/unfunded placement is rejected without minting birds. No runtime probe.
