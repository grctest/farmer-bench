# Stage 1 — Identity, role and reachability (co-op vs competitor)

**Verdict:** Functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify `loadCommunityCatalog` loads `neighbour-coop` with kind `coop`, 4.2 km north and standing 50, that `findNeighbour` resolves it uniquely, `get_community` exposes it, `npc-prairie` is a separate competing NPC farm and no tool/alias conflates them, and `coop_contract` is reachable and provider-visible.

## Evidence matrix

| Gate | Public tool / action | Registration / schema / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Identity | `get_community` | `communityToolEntries` order 84, domain `community`, phase `*`, no `available` predicate | `registry/community.ts:get_community` → `communityReport(state)` | read-only | none | `state.neighbours` seeded from catalog | `communityReport.neighbours[]` includes id/name/kind/standing/band/distanceKm/bearing | none | source-verified |
| Catalog load | (loader) | `catalog/community.ts#loadCommunityCatalog` → `parseCommunityCatalog` | `assertCommunityReferences` rejects duplicate ids | none | none | `catalog/data/community/neighbours.json` | - | - | source-verified |
| Co-op entry | (data) | `neighbours.json` entries[6]: `id: neighbour-coop`, `name: Prairie Growers Co-op`, `kind: coop`, `acres: 0`, `distance_km: 4.2`, `bearing: north`, `standing: 50` | - | - | - | seeded in `scenario.ts:746-758` | - | - | source-verified |
| Unique lookup | (helper) | `community.ts#findNeighbour` returns first by id | `findNeighbour` | read-only | - | - | - | - | source-verified |
| Competitor separation | `get_community` / competitor arena | `catalog/data/competitors/competitors.json` `npc-prairie` "Prairie Grain Partners", 1120 ac, behaviour aggressive | `counterpartyKind('npc-prairie') === 'npc_farm'` (`negotiation.ts:41`) | none | `competitor-arena.ts` | competitors are not `state.neighbours` | not in `get_community` | none | source-verified |
| Co-op channel | `get_marketing_channels` / `get_elevator_matrix` | `catalog/data/markets/markets.json:43-57` channel `coop_contract`, `channel_type: coop` | channel readouts; `deliver_to_coop` | none on read | - | - | appears in channel readouts | none | source-verified |
| Delivery tool visible | `deliver_to_coop` | `communityToolEntries` order 84.5, domain `community`, phase `M/A/E`, `acceptsDryRun: true`, no `available` predicate; fallback args `lotId, lot_id, bushels, quantity` | `registry/community.ts:516` | see stages 5/7 | - | - | - | - | source-verified |

## Findings

- No identity or reachability defect found. `neighbour-coop` is loaded once (duplicate ids rejected by `assertCommunityReferences`), is kind `coop` at 4.2 km north with standing 50, and is exposed by `get_community`.
- `npc-prairie` is a distinct competing farm in the competitors catalog and resolves to `counterpartyKind === 'npc_farm'`; `coop_contract`/`coop`/`neighbour-coop` resolve to `coop_buyer`. No alias or tool conflates them.
- `deliver_to_coop` is registered once, agent-admitted, provider-visible, and offered in morning/afternoon/evening.
- Minor reachability friction: `deliver_to_coop` has no `available` predicate, so it is offered to non-members (returns `PRECONDITION_FAILED { enablingTool: 'join_coop' }`).

Related findings: none blocking at this stage (see COOP-H4 for readout gating and COOP-C2 for the membership gate).
