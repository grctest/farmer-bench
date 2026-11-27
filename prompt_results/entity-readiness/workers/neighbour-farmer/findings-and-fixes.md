# Findings and fixes — Neighbour farmer

Evidence classes: every finding is **source-verified** unless marked otherwise. No runtime probe was executed; nothing here is claimed as runtime-probed.

| ID | Severity | Finding | Source evidence |
|---|---|---|---|
| NF-01 | Medium | Shared elevator slot contention is provisional rather than a fully modelled contest between player and NPC. | `engine/elevator.ts:871` |
| NF-02 | Medium | Standing-derived price/term bands are not fully enumerated in source; `communityTermsMultiplier` is a provisional multiplier. | `engine/community.ts:135` |
| NF-03 | Low | `sensitive_crop=false` for neighbour-hansen; drift relevance comes from farm kind and 0.8 km proximity, not a sensitive-crop flag. | `catalog/data/community/neighbours.json` |
| NF-04 | High | No fixed-seed 365-day run authorized; relationship profitability and year-boundary durability unprobed. | `source-only` |

## Fix proposals and regression scenarios

- **NF-01** — Fix: Implement explicit slot queue or downgrade claim. Positive regression: A contested slot books once. Negative regression: A double booking is refused.
- **NF-02** — Fix: Publish the band table or implement per-band terms. Positive regression: Higher standing yields a better price. Negative regression: A caller cannot override the derived price.
- **NF-03** — Fix: Document the actual drift-exposure basis. Positive regression: Hansen appears in drift risk. Negative regression: No false sensitive-crop claim.
- **NF-04** — Fix: Authorize seeded probe. Positive regression: Seeded run reaches terminal state. Negative regression: Guard paths fail safely.
