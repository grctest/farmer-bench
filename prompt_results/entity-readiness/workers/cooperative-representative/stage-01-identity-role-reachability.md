# Stage 1 — Identity, role and reachability

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbour-coop` kind `coop`, 4.2 km north, standing 50 | `src/farmbench/catalog/data/community/neighbours.json:73-82` | source-verified |
| Unique-id validation on load | `src/farmbench/catalog/community.ts:39-71` | source-verified |
| `findNeighbour` resolves by id | `src/farmbench/engine/community.ts:222-227` | source-verified |
| `get_community` exposes it | `src/farmbench/tools/registry/community.ts:357-368` | source-verified |
| `npc-prairie` is a separate competitor | `src/farmbench/catalog/data/competitors/competitors.json:32` | source-verified |
| `counterpartyKind` = `coop_buyer` | `src/farmbench/engine/negotiation.ts:31-38` | source-verified |
| `coop_contract` channel provider-visible | `src/farmbench/tools/registry.ts:124-205,736-738`; `markets.json:33-47` | source-verified |

## Complete trace

- Catalog loads once with unique ids/non-empty names (`catalog/community.ts:9-71`); `createNeighbourState` persists standing/flags (`community.ts:189-219`).
- `get_community`/`get_reputation` expose neighbour and `neighbour:<id>` reputation (`community.ts:303-329,357-368`).
- `counterpartyKind` classifies co-op ids as `coop_buyer`, never NPC; `trade_with_neighbour` does not enforce that boundary (NB-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Identity/kind/distance/standing match prompt — yes. No alias conflates co-op with `npc-prairie` — yes. Channel reachable — yes.

## Findings raised here

- NB-01 (Medium) (boundary leak at generic trade tool).
