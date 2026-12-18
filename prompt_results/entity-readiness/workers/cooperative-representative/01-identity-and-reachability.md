# Stage 1 — Identity, role and reachability: co-op vs competitor

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify `loadCommunityCatalog` loads `neighbour-coop` with kind `coop`, 4.2 km north, standing 50; `findNeighbour` resolves it uniquely; `get_community` exposes it; `npc-prairie` is a separate competing NPC farm, not the co-op; no tool/alias conflates them; `coop_contract` is reachable and provider-visible without hidden prerequisites.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified + committed-artifact |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_community` (`domain: 'community'`, `action: 'get_community'`, `phase: '*'`, generated read schema narrowed to identity/filter keys); `get_reputation` (`action: 'get_reputation'`, `phase: '*'`, required alias group `[[counterpartyId, counterparty_id, id]]`). Co-op identity is exposed through these reads; no dedicated `get_coop_neighbour` tool exists.
- **Registration and availability predicate.** `src/farmbench/tools/registry/community.ts#communityToolEntries` registers each once (orders 83/84). No `placeholder`, `available` or `prerequisite` on either; `src/farmbench/tools/registry.ts#providerVisibleTools`/`#exportToolSchemas` admit them through `isAgentAdmitted`.
- **Handler.** `get_community` invokes `communityReport(state)` and `buyerStaffView`; `get_reputation` resolves `neighbour:<id>` via `findNeighbour` and returns `neighbour.standing`, `kind`, `band`.
- **Engine mutation.** None (read-only). Catalogue load is `src/farmbench/catalog/community.ts#loadCommunityCatalog` → `parseCommunityCatalog` → `#assertCommunityReferences` (unique ids, non-empty names).
- **Scheduler/Night caller.** None for identity; `src/farmbench/engine/scenario.ts#buildStartingState` maps `catalog.community.neighbours` through `createNeighbourState` at opening (lines 752–765) and pre-seeds `reputation` with `Object.values(COUNTERPARTY)` plus `neighbour:<id>` keys (811–815).
- **Persisted state and invariants.** `NeighbourState` rows in `state.neighbours`; `assertNeighbourState`/`assertCommunityReferences` guard shape and uniqueness.
- **Observation/alert.** `communityReport.neighbours[]` publishes `id`, `name`, `kind`, `standing`, `band`, `distanceKm`, `bearing`.
- **Ledger/NAV settlement.** None.
- **Exact source symbols.** `src/farmbench/catalog/community.ts#loadCommunityCatalog`, `#assertCommunityReferences`; `src/farmbench/catalog/data/community/neighbours.json`; `src/farmbench/catalog/data/competitors/competitors.json`; `src/farmbench/engine/community.ts#findNeighbour`, `#communityReport`, `#createNeighbourState`; `src/farmbench/engine/negotiation.ts#counterpartyKind`; `src/farmbench/tools/registry/community.ts#communityToolEntries`; `src/farmbench/tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`, `#TOOL_BY_NAME` duplicate guard.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `neighbour-coop` loads once, kind `coop`, 4.2 km north, standing 50 | committed-artifact + source-verified | `neighbours.json:73-82`; `loadCommunityCatalog`, `#assertCommunityReferences` | Confirmed |
| `findNeighbour` resolves uniquely | source-verified | `community.ts#findNeighbour` (single `.find`), unique-id assert at load | Confirmed |
| `get_community` exposes the neighbour and band | source-verified | `communityToolEntries` order 84; `#communityReport` neighbours map | Confirmed |
| `npc-prairie` is a separate competing NPC farm | committed-artifact + source-verified | `competitors.json:32-42` (`Prairie Grain Partners`); `counterpartyKind` returns `npc_farm` for `npc-` prefix | Confirmed |
| No tool/alias conflates co-op with competitor | source-verified | `deliver_to_coop` hard-codes `COOP_DELIVERY_BUYER_ID`; `counterpartyKind` branches `coop_buyer` vs `npc_farm`; no alias maps `npc-prairie` to co-op | Confirmed |
| `coop_contract` channel reachable and provider-visible | source-verified + committed-artifact | `markets.json:43-61` channel_type `coop`; `deliver_to_coop` registered once, no availability/prerequisite predicate | Confirmed |

## Findings

None in this stage. (The recorded-facts caveat: catalogue rows are `committed-artifact` evidence, not a runtime probe of the loader.)

## Verdict

**Fully functional** at source level for identity, uniqueness, distinctness and reachability. Runtime not re-probed.
