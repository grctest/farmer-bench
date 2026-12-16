# Stage 1 - Identity, catalog and acquisition

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `animals.json` `feedlot`: 120000c/head; `parseAnimalCatalog` | source-verified | pass |
| Reachable | `HERD_CAPACITY_CAPS.feedlot = 60`; housing cap agrees | source-verified | pass |
| Executed | `buyLivestock` cap/housing/cash guards before mutation | source-verified | pass |
| Effective | Herd created by the buy handler | source-verified | pass |
| Observable | Guide/status publish the cap | source-verified (registration) | pass |
| Alias | `beef_feedlot` alias is **not** present in `animals.json` or `parseAnimalCatalog`; `src/farmbench/engine/calibrated-livestock.ts#SPECIES_ID_ALIASES` maps `feeder`/`feedlot_cattle` to `feedlot` but not `beef_feedlot` | source-verified | fail (Low) |

**Verdict.** Partial: acquisition is sound; the advertised calibrated alias `beef_feedlot` is missing (see findings F-F1).
