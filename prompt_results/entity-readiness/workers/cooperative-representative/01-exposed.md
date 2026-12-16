# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Catalog identity | `neighbour-coop` 'Prairie Growers Co-op', kind coop, 4.2 km north (`src/farmbench/catalog/data/community/neighbours.json`) | source-verified |
| Distinct from NPC | `npc-prairie` is a competitor, not the co-op (`src/farmbench/catalog/data/competitors/competitors.json`) | source-verified |
| Reputation keys | `COUNTERPARTY.coop` and `.coopContract` (`src/farmbench/engine/reputation.ts:36-38`) | source-verified |

## Trace

- Tool: `manage_coop`/community tools
- Registry: `communityToolEntries` (`src/farmbench/tools/registry/community.ts`)
- Symbols: `COUNTERPARTY.coop`
- Class: source-verified

## Assessment

Pass.
