# Stage 1 - Identity, role and reachability

Stage verdict: **Fully functional** technically.

The Hansen neighbour loads once from the catalog with the documented facts, resolves uniquely, is exposed through the community tools, and is a separate entity from the `npc-hansen` competitor.

## Trace

| Step | Evidence (source-verified) |
|---|---|
| Catalog load | `loadCommunityCatalog` reads `neighbours.json` ([[src/farmbench/catalog/community.ts#loadCommunityCatalog]] 9-26) and validates unique ids (34-66). |
| Hansen row | `id: neighbour-hansen`, name "Hansen Family Farm", `kind: farm`, `acres: 160`, `crop_id: corn`, `distance_km: 0.8`, `bearing: north`, `sensitive_crop: false`, `water_body: false`, `standing: 50` (catalog/data/community/neighbours.json:5-16). |
| Resolution | [[src/farmbench/engine/community.ts#findNeighbour]] (235-240) by exact id; ids are unique by the loader. |
| Exposure | `get_community` (registry/community.ts:486-505) and `get_reputation` (417-485) publish the neighbour and reputation records. |
| Standing init | [[src/farmbench/engine/community.ts#createNeighbourState]] (202-233) seeds `standing`, `complaints: 0`, `lastInteraction*`. |
| Distinct NPC | `npc-hansen` in catalog/data/competitors/competitors.json:6-20 (640 acres, `starting_nav_cents: 420000000`, corn/soybean/winter_wheat, `labour_crew: 3`, `machine_count: 6`, `contractor_capacity_pct: 35`, `behaviour: conservative`); arena [[src/farmbench/engine/competitor-arena.ts]] creates it as a competitor with NAV/cash and daily returns. |
| Never conflated | The neighbour lives in `state.neighbours`; the NPC lives in `state.competitors.competitors`. `counterpartyKind` treats `npc-` ids as `npc_farm` (negotiation.ts:39). |

## Findings

- **NF-03 (Low)** - `counterpartyKind('neighbour-hansen')` falls through to `unknown`.
