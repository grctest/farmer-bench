# Stage 1 — Identity, catalog and acquisition

**Verdict: fully functional (source-verified).** `sheep` is a distinct choice from cattle, acquired 8–80 head at 25,000¢/head with live caps.

| Claim | Evidence | Source |
|---|---|---|
| Catalog loads `sheep` | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 8–80 cap enforced | source-verified | `registry-livestock-sales.ts:1316` (80), `:1332` (min 8), `buyLivestock:1430,1459` |
| Cash debit + inventory | source-verified | `buyLivestock` ledger/inventory writes |
| Provider-visible livestock tool | source-verified | livestock domain registry |

`createLivestockSystem` is only the tick system; `buyLivestock` creates the herd. A 1-head purchase is rejected; housing-cap bypass via `housingId` is closed (`:1458-1485`). No runtime probe.
