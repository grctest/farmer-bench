# Stage 1 - Catalog identity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/catalog/data/competitors/competitors.json` row `npc-hansen`; `parseCompetitorCatalog` enforces unique ids | committed-artifact / source-verified | pass |
| Reachable | `src/farmbench/catalog/loader.ts#buildCatalogBundle` resolves `crop_ids` and `starting_parcel_ids` against the crop and parcel catalogs | source-verified | pass |
| Executed | `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics` derives economics | source-verified | pass |
| Effective | `competitorJitter` derives ±2% NAV jitter from a canonical hash; standing 50±5; cash 12%/22% of NAV by behaviour | source-verified | pass |
| Observable | `publicCompetitorRows` returns copied rows (mutating them cannot change persisted state) | source-verified | pass |
| Settled | No caller-supplied strength is accepted | source-verified | pass |

**Verdict.** Pass.
