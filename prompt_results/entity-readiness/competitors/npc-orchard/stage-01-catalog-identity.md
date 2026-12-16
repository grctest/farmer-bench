# Stage 1 - Catalog identity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `competitors.json` `npc-orchard` row; unique-id parser | committed-artifact / source-verified | pass |
| Reachable | Bundle assembly resolves crop and parcel ids | source-verified | pass |
| Executed | `competitorOpeningEconomics` derives economics | source-verified | pass |
| Effective | No caller-supplied strength | source-verified | pass |
| Observable | `publicCompetitorRows` returns copies | source-verified | pass |
| Settled | Row is immutable catalog data | source-verified | pass |

**Verdict.** Pass.
