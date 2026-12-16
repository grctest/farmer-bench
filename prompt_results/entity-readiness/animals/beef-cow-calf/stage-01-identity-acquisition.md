# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` `beef_cow_calf`: 150000c/head; `parseAnimalCatalog` validates unique ids | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.beef_cow_calf = 40`; `HERD_MIN_CAPACITY_CAPS.beef_cow_calf = 6`; `HERD_HOUSING_CAPS` agrees | source-verified | pass |
| Executed | `buyLivestock` checks minimum, cap, housing and cash before mutation | source-verified | pass |
| Effective | Distinct species from `feedlot` and `dairy_cow` (separate catalog rows and growth curves) | source-verified | pass |
| Observable | Guide/status publish the herd range | source-verified (registration) | pass |
| Settled | Purchase posting only | source-verified (guard order) | pass |

**Verdict.** Pass at source.
