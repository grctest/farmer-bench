# Stage 1 - Catalog identity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `competitors.json` `npc-willow` row | committed-artifact | pass |
| Reachable | Bundle resolves crops (`alfalfa`, `canola`) and parcel | source-verified | pass |
| Executed | `competitorOpeningEconomics` | source-verified | pass |
| Effective | No caller may alter it | source-verified | pass |
| Observable | Copied public rows | source-verified | pass |
| Settled | Catalog immutable | source-verified | pass |

**Verdict.** Partial: the entity is named "Willow Creek Apiary" but carries field-crop enterprises and no apiary state - a naming/identity mismatch worth a Low finding (see findings).
