# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog identity matches the prompt | 45 acres pumpkin, 1.2 km east, `sensitive_crop: true` (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Reachable neighbour state | `findNeighbour`/`createNeighbourState` (`src/farmbench/engine/community.ts:201`, `:234`) | source-verified |

## Trace

- Tool: `get_community_status`
- Symbols: `findNeighbour`
- Class: source-verified

## Assessment

Pass.
