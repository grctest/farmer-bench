# 01 — Identity, role and reachability

**Scope.** `neighbour-foodbank` identity and placement, `findNeighbour`
uniqueness, `get_community` exposure, provider visibility through
`communityToolEntries`, counterparty classification, and the no-sale-alias
boundary.

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Trace

| Element | Exact source |
|---|---|
| Catalog row | `src/farmbench/catalog/data/community/neighbours.json` — id `neighbour-foodbank`, name "Milltown Food Bank", `kind: "food_bank"`, `distance_km: 3.1`, `bearing: "south"`, `standing: 50`, `acres: 0` |
| Catalog loader | `src/farmbench/catalog/community.ts#loadCommunityCatalog` → `parseCommunityCatalog` → `assertCommunityReferences` (unique ids, non-empty name) |
| Opening state | `src/farmbench/engine/scenario.ts#buildStartingState` maps catalog rows via `createNeighbourState`; seeds `reputation` with `neighbour:<id>` for every neighbour |
| Resolution | `src/farmbench/engine/community.ts#findNeighbour` (linear match on `id`) |
| Tool registration | `src/farmbench/tools/registry/community.ts#communityToolEntries` — `get_reputation` (order 83, phase `*`), `get_community` (order 84, phase `*`), `trade_with_neighbour` (order 85, phase `M/A/E`), `donate` (order 87, phase `M/A/E`). Single registration each (`rg` found one `name: 'donate'` etc.). |
| Availability | `src/farmbench/tools/registry.ts#availableToolsForState` → `toolsForPhase(phase)`; no `available` predicate or `prerequisite` on `donate`/`get_community` → always in window (phase `*` for reads, `M/A/E` for donate) |
| Provider schema | `src/farmbench/tools/registry.ts#exportToolSchemas` → `providerVisibleTools` → `fallbackInputSchema` + `canonicalizeProviderSchema`; `REQUIRED_TOOL_ARGS.donate` = `[['neighbourId','neighbour_id','recipient']]` |
| Read handler | `get_community` → `communityReport(state)` (neighbour rows include id, name, kind, standing, band, distanceKm, bearing, donatedPoints, pricedStanding) |
| Reputation read | `get_reputation` special-cases `counterpartyId.startsWith('neighbour:')`, resolves via `findNeighbour`, returns `kind` and `counterpartyKind: counterpartyKindForNeighbour(neighbour)` |
| Classification | `src/farmbench/engine/community.ts#counterpartyKindForNeighbour` → `'food_bank'`; `src/farmbench/engine/negotiation.ts#counterpartyKind('neighbour-foodbank')` → `'unknown'` (no neighbour branch) |
| Sale-channel aliasing | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` → `trade_with_neighbour` refuses `food_bank` with `INVALID_COUNTERPARTY`; `ALIAS_TOOL_ENTRIES` (`src/farmbench/tools/registry.ts`) contains only consultation/env aliases; no alias maps a sale tool to a neighbour id |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `neighbour-foodbank` is `food_bank`, 3.1 km south, standing 50 | catalog JSON + loader | source-verified |
| Catalog ids are unique per load | `assertCommunityReferences` | source-verified |
| `findNeighbour` resolves it uniquely | exact-id match over loaded neighbours | source-verified |
| `get_community` exposes kind/standing/band | `communityReport` | source-verified |
| `counterpartyKindForNeighbour` → `food_bank` | explicit branch | source-verified |
| `counterpartyKind` → `unknown` for a neighbour | fallthrough return | source-verified |
| `donate` is provider-visible and not duplicated | single registration, `providerVisibleTools` | source-verified |
| No sale tool aliases the food bank | `TRADE_COUNTERPARTY_KINDS`, `ALIAS_TOOL_ENTRIES` | source-verified |
| Runtime exposure / strict-schema acceptance | not executed | not re-probed |

## Observation / alerts

`buildObservation` projects neighbour rows (kind/name/standing/distanceKm) and
`externalities.community` (donation count, remaining intake) — see stage 08/13.
There is no alert naming the food bank (FB-L4).

## Findings

None at this stage (FB-L4 belongs to stage 08).
