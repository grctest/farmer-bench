# Stage 1 — Identity, catalog and acquisition

**Verdict: fully functional (source-verified).** `beef_cow_calf` is a distinct choice, acquired 6–40 head at 150,000¢/head with live caps.

| Claim | Evidence | Source |
|---|---|---|
| Catalog loads id | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 6–40 cap enforced | source-verified | `registry-livestock-sales.ts:1316` (40), `:1333` (6), `buyLivestock:1430,1459` |
| Cash debit + inventory head count | source-verified | `buyLivestock` ledger/inventory writes |
| Provider-visible livestock domain | source-verified | registry entries |

`createLivestockSystem` is only the tick system; `buyLivestock` creates the herd. Out-of-range/unfunded purchase rejected. No runtime probe.
