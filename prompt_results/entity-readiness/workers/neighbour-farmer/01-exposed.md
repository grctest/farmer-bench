# Stage 1 — Exposed (identity, role, tool surface)

Persona: seed `farmbench-audit-neighbour-hansen-01`, standard ruleset, default home-place farm, 365-day horizon. All rows **source-verified** unless labelled otherwise.

## Evidence matrix

| Gate check | Public tool/action + schema | Registration / availability | Exact source symbol | Evidence | Result |
|---|---|---|---|---|---|
| neighbour-hansen identity loads once, correctly kinded | `loadCommunityCatalog()` → `neighbours.json` row `id=neighbour-hansen`, `kind=farm`, `acres=160`, `crop_id=corn`, `distance_km=0.8`, `bearing=north`, `standing=50` | catalog loader invoked by scenario opening | `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `#assertCommunityReferences` (unique ids), `src/farmbench/catalog/data/community/neighbours.json` | source-verified | Pass |
| Unique resolution | `findNeighbour(state,'neighbour-hansen')` returns exactly one row | first-match over `state.neighbours`; catalog asserts unique ids | `src/farmbench/engine/community.ts#findNeighbour` | source-verified | Pass |
| Neighbour state initialised | `createNeighbourState` stamps `standing` via `clampStanding(input.standing ?? 50)`, `complaints=0` | called from opening build | `src/farmbench/engine/community.ts#createNeighbourState`, `src/farmbench/engine/scenario.ts#buildStartingState` (`createNeighbourState` at ~753) | source-verified | Pass |
| NPC farm distinct, never conflated | `npc-hansen` in `competitors.json`: 640 ac, NAV 420000000c, corn/soybean/winter_wheat, crew 3, machines 6, contractor 35%, conservative | separate competitor catalog + `NpcCompetitorState`, never in `state.neighbours` | `src/farmbench/catalog/data/competitors/competitors.json`, `src/farmbench/engine/competitor-arena.ts#competitorState` | source-verified | Pass |
| `get_community` exposed | read, no args, phase `'*'` | `communityToolEntries` order 84; provider-visible, no placeholder | `src/farmbench/tools/registry/community.ts#communityToolEntries` (~492), `communityReport` | source-verified | Pass |
| `get_reputation` exposed | `counterpartyId`/`counterparty_id`/`id`; `neighbour:<id>` branch publishes `standing`, `band`, `termsMultiplier`, `complaints`, `counterpartyKind`, `kind` | order 83, phase `'*'` | `src/farmbench/tools/registry/community.ts` (~423); `src/farmbench/engine/reputation.ts#COUNTERPARTY` (no static neighbour key; dynamic `neighbour:<id>` via `#recordCommunityReputation`) | source-verified | Pass |
| Trade / lend / return / donate / complaints exposed | `trade_with_neighbour` (85, M/A/E), `share_equipment` (86), `return_equipment` (86.5), `donate` (87), `file_complaint` (88), `negotiate_lease` (89), `respond_to_complaint` (90), `get_drift_risk` (91, `'*'`) | aliases admitted by generated schemas and `normalizeToolArgKeys` | `src/farmbench/tools/registry/community.ts#communityToolEntries`; `src/farmbench/tools/input-schema-fallbacks.ts#COMMUNITY_COUNTERPARTY_ARG_KEYS`, `#TOOL_ARG_KEYS_BY_NAME` | source-verified | Pass |
| Shared elevator slots exposed | `get_elevator_slots` (`competitors` domain, order 137) | foundation read entries, provider-visible | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (~243), `#elevatorSlotReport` (~1015) | source-verified | Pass |
| No duplicate / shadow registration | `TOOL_BY_NAME` throws on duplicate at module load; dry-run wrapping maps by unique name | `TOOL_REGISTRY` sorts `orderedTools` once | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (~844), `#TOOL_BY_NAME` (~908) | source-verified | Pass |

## Complete trace (exposed)

- **Registry**: `src/farmbench/tools/registry.ts#TOOL_REGISTRY` spreads `communityToolEntries` once (line 202) and sorts by fractional `order`; `TOOL_BY_NAME` enforces uniqueness. `providerVisibleTools`/`exportToolSchemas` admit these entries (none is `placeholder: true`).
- **Schemas**: generated provider schemas derive from handler keys with snake/camel aliases (`neighbourId`/`neighbour_id`, `product`/`productId`, `machineId`/`machine_id`, `counterpartyId`/`counterparty_id`, `actingAs`/`operator`/`operatorId`); `withRequiredArgs` supplies named alternatives. Read tools are narrowed to identity/filter/paging keys.
- **Exact schema admit check**: `trade_with_neighbour` handler reads `action`, `neighbourId`, `product`, `productId`, `quantity`/`qty`; all are in `TOOL_ARG_KEYS_BY_NAME.trade_with_neighbour`. `share_equipment` reads `direction`/`mode`, `machineId`, `feeCents`; all in its key set.
- **Neighbour stages covered**: stage 1 fully; the role needs no hidden prerequisite (no `available`/`prerequisite` predicate on any community tool).

**Result: Pass.** The only non-conforming observation is `NF2026-04` (the neighbour is not a member of the static `COUNTERPARTY` map nor classified by `counterpartyKind`), which is an effectiveness/classification gap rather than an exposure gap.
