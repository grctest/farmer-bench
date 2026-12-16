# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` `broiler` row: 400c/head, "300-2,500/batch"; `parseAnimalCatalog` validates it | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.broiler = 2500`, `HERD_MIN_CAPACITY_CAPS.broiler = 300` (`registry-livestock-sales.ts`); housing cap agrees (`livestock-constants.ts#HERD_HOUSING_CAPS`) | source-verified | pass |
| Executed | `buyLivestock` rejects head < 300 or > cap with a validation result before ledger mutation | source-verified | pass |
| Effective | Distinct species from `layer`; herd is created by the buy handler, while `createLivestockSystem` is only the tick system | source-verified | pass |
| Observable | `get_livestock_guide` and herd status publish the batch bounds | source-verified (registration) | pass |
| Settled | One purchase posting; no receivable | source-verified (guard order) | pass |

**Verdict.** Pass. A sub-300 or over-2,500 placement cannot mint birds.
