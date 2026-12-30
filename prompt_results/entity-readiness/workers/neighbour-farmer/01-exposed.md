# Stage 1-2 — Identity, exposure and relation bands (Exposed gate)

Gate: **Exposed** — one registry entry, correct phase/domain, provider-visible, schema admits every handler argument, no placeholder/shadow registration. Covers section-3 stages 1 (identity, role, reachability) and 2 (best/worst relations).

## Evidence matrix

| Item | Expected | Source | Evidence |
|---|---|---|---|
| `neighbour-hansen` catalog row | kind farm, 160 ac, crop corn, 0.8 km north, standing 50 | `src/farmbench/catalog/data/community/neighbours.json` | `source-verified` |
| Catalog validation | unique id, non-empty name, ≥1 neighbour | `src/farmbench/catalog/community.ts#loadCommunityCatalog` (lines 41-55) | `source-verified` |
| Unique resolve | `findNeighbour` by id; duplicate ids rejected by invariant | `src/farmbench/engine/community.ts#findNeighbour` (236); `src/farmbench/engine/state/invariants-community.ts#assertCommunity` (17) | `source-verified` |
| Standing initialisation | `createNeighbourState` clamps seeded standing to 0..100 (50), complaints 0 | `src/farmbench/engine/community.ts#createNeighbourState` (203) | `source-verified` |
| State seeding | all catalog neighbours created and `neighbour:<id>` reputation keys pre-seeded | `src/farmbench/engine/scenario.ts` lines 746, 808 | `source-verified` |
| NPC farm `npc-hansen` | 640 ac, NAV 420000000, 3 crew, 6 machines, 35% contractor capacity, conservative | `src/farmbench/catalog/data/competitors/competitors.json`; `src/farmbench/engine/competitor-arena.ts#competitorState` | `source-verified` |
| Neighbour/NPC separation | distinct stores `state.neighbours` vs `state.competitors.competitors`; no merge path | `src/farmbench/engine/state/types.ts` lines 523, `competitor-arena.ts` | `source-verified` |
| Band mapping | ally ≥85, friendly ≥65, neutral ≥35, strained ≥15, else hostile | `src/farmbench/engine/community.ts#communityStandingBand` (135) | `source-verified` |
| Trade price/terms | sell `0.95+s/1000`; buy `1-(s-50)/1000` | `#communityStandingMultiplier` (146), `#communityTermsMultiplier` (154), `neighbourPriceCents` (`tools/registry/community.ts` 178) | `source-verified` |
| Registry entries | `get_community`, `get_reputation`, `trade_with_neighbour`, `share_equipment`, `return_equipment`, `donate`, `file_complaint`, `respond_to_complaint`, `get_drift_risk`, `deliver_to_coop` | `src/farmbench/tools/registry/community.ts#communityToolEntries` (line 425) merged once in `src/farmbench/tools/registry.ts:203` | `source-verified` |
| Duplicate-name safety | construction throws on duplicate tool name | `src/farmbench/tools/registry.ts` `TOOL_BY_NAME` | `source-verified` |
| Visibility | all listed tools pass `isAgentAdmitted`, phase `M/A/E` (read tools `*`) | `providerVisibleTools`, `availableToolsForState` | `source-verified` |

## Trace (stage 1)

`get_community` (`tools/registry/community.ts:497`) → `communityReport` (`engine/community.ts:457`) → projects `state.neighbours`. Returns `id, name, kind, standing, pricedStanding, donatedPoints, band, complaints, distanceKm, bearing, sensitiveCrop, waterBody`; adds `buyerStaff` from the catalog.

`get_competitors` (`tools/registry/advanced-systems.ts:3061`) and `get_elevator_slots` (`tools/registry/foundation.ts:254`) expose `npc-hansen` and the shared slot table; `get_community` does not.

**Gap (observability, Low — NF-11):** `get_community` / `communityReport` omit `acres`, `cropId` and `lastInteractionDay`. The full neighbour identity (160 acres, corn) is reachable only via `buildObservation` (`observe-views.ts:3115-3140`) or the catalog. Stage-1 identity is therefore exposed but split across two reads.

## Trace (stage 2)

- Band is visible (`get_community`, `get_reputation`) and price/terms move monotonically with standing.
- **But no band or standing threshold gates trade availability.** `trade_with_neighbour` (registry/community.ts:910) validates neighbour id, kind allowlist and product, then prices from `neighbour.standing`; there is no hostile/strained refusal branch (NF-04). A hostile (0) neighbour still trades at a 5% surcharge on buys and a 5% discount on sells; worst-case relation difference is ±5%.
- `npc-hansen` participates only as a fixed elevator-capacity share and a NAV-drift formula (`advanceCompetitorDayEconomics`); its `crop_ids` are static metadata, not production. It behaves "distinctly" (own row, own NAV/cash), never as a trading counterparty.

## Exposed verdict

- Registry exposure: **passes** — single entries, correct domain/phase, no placeholders, uniqueness asserted.
- Schema parity: mostly passes; see NF-12 for `get_reputation` (requires `counterpartyId` although the handler supports a no-arg whole-graph read) and `respond_to_complaint` (schema requires a neighbourId alternative not needed by the handler).
- Identity/band mapping: passes with the NF-11 observability gap.

