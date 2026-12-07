# Stages 1, 2 and 3 — Identity/reachability; best/worst relations; standing credential & reputation

## Verdict
- Stage 1: **Partially functional** (`neighbour-hansen` real; `npc-hansen` absent).
- Stage 2: **Partially functional**.
- Stage 3: **Partially functional** (standing is real, but outside `COUNTERPARTY`).

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `get_community` | catalog loader | community report | reads neighbours | — | `state.neighbours` | standing band, complaints | donated points neutralized | `catalog/data/community/neighbours.json:5-14`; `community.ts:476` | source-verified |
| 1 | `findNeighbour` | by id | community | none | — | `NeighbourState` | — | — | `community.ts:235` | source-verified |
| 1 | `createNeighbourState` | init | community | clamps standing | — | `NeighbourState` | — | — | `community.ts:202` | source-verified |
| 1 | NPC farm `npc-hansen` | not found | — | — | competitor arena is generic | `CompetitorArenaState` | `get_competitors` | NPC NAV | `competitor-arena.ts:153` | source-verified absence |
| 2 | `trade_with_neighbour` | standing precondition | community registry | terms multiplier | — | neighbour standing, inventory, cash | OK/refusal codes | `postLedgerEntry` | `tools/registry/community.ts:859`; `community.ts:150` | source-verified |
| 2 | band | `communityStandingBand` | community | none | — | standing | ally/friendly/neutral/strained/hostile | `communityStandingMultiplier` | `community.ts:132,142` | source-verified |
| 3 | `get_reputation` | reputation graph | observe/reputation | none | — | `reputation.counterparties` | score/band | terms/price | `reputation.ts:18,158` | source-verified |
| 3 | neighbour standing | `adjustNeighbourStanding` bounded delta | community | clamps 0..100, stamps interaction | Night/events | `neighbours[].standing` | `get_community` | terms multiplier | `community.ts:570` | source-verified |
| 3 | reputation mirror | `neighbourReputationKey` = `neighbour:<id>` | community | mirrors standing | — | reputation key | `get_reputation` | — | `community.ts:920` | source-verified |

## Trace
`neighbour-hansen` is loaded from the community catalog with kind `farm`, 160 acres, `crop_id: corn`,
0.8 km north and standing 50 (`neighbours.json:5-14`); `createNeighbourState` clamps standing to
0..100 and initialises complaint count (`community.ts:202-232`); `findNeighbour` resolves it
uniquely by id (`community.ts:235`). Standing maps to a band (`community.ts:132`) and to price/terms
multipliers (`community.ts:142,150`). `adjustNeighbourStanding` is the bounded persisted writer
(`community.ts:570-593`).

## Defects / limits
- **No `npc-hansen`.** A repository-wide search for `npc-hansen` returns nothing; `neighbour-hansen`
  exists only in `neighbours.json`. NPC competition is the generic, catalog-driven
  `competitor-arena.ts`. The persona's 640 acres / NAV 420000000¢ / 3 crew / 6 machines / 35%
  contractor capacity are not attached to any Hansen entity. See NF-01.
- `COUNTERPARTY` (`reputation.ts:18-42`) has elevator, processor, landlord, vet, contractor,
  beekeeper, regulator, coop, etc., but **no neighbour key**. Neighbour standing is tracked on
  `NeighbourState` and mirrored to `neighbour:<id>`. The premise's "COUNTERPARTY includes the
  relevant neighbour/elevator keys" is only half true. See NF-02.
