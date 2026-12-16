# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog identity | `neighbour-hansen` 'Hansen Family Farm', kind farm, 160 acres, corn, 0.8 km north, sensitive_crop false, standing 50 (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Distinct NPC farm | competitor catalog entry `npc-hansen` (`src/farmbench/catalog/data/competitors/competitors.json`) | source-verified |
| Standing state created at opening | `createNeighbourState` (`src/farmbench/engine/community.ts:201`) | source-verified |

## Trace

- Tool: `get_community_status`
- Registry: community/observe entries
- Persisted: neighbour standing seam
- Symbols: `findNeighbour`, `createNeighbourState`
- Class: source-verified

## Assessment

Pass: the neighbour and its NPC are distinct catalog entities.
