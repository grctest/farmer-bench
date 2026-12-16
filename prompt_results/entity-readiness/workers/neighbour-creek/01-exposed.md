# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog identity matches | water_body true, 0.4 km south, kind water_body (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Setback identity | `WATER_SETBACK_NEIGHBOUR_ID = 'neighbour-creek'` and `WATER_SETBACK_MIN_DISTANCE_M = 30` (`src/farmbench/engine/community.ts:913-914`) | source-verified |

## Trace

- Tool: `get_community_status`
- Symbols: `WATER_SETBACK_NEIGHBOUR_ID`
- Class: source-verified

## Assessment

Pass.
