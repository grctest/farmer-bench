# Stage 1 — Identity, role and reachability

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| neighbour-coop kind coop, 4.2 km north, standing 50 | `src/farmbench/catalog/data/community/neighbours.json` | source-verified |
| npc-prairie = Prairie Grain Partners, separate NPC | `src/farmbench/catalog/data/competitors/competitors.json` | source-verified |
| coop ids -> coop_buyer; npc-* -> npc_farm | `src/farmbench/engine/negotiation.ts:31-66` | source-verified |
| `findNeighbour`/`get_community` single entries | `src/farmbench/engine/community.ts:222-227; src/farmbench/tools/registry/community.ts:285-369` | source-verified |
| coop_contract 2% premium / 4000 bu/day | `src/farmbench/catalog/data/markets/markets.json` | source-verified |

## Complete trace

- `loadCommunityCatalog` validates unique ids/non-empty names (`catalog/community.ts:9-71`); co-op id appears once.
- Registered tools: `get_community`, `get_reputation`, `deliver_to_coop`, `join_coop`, `pay_coop_call`, `schedule_coop_capital_call`.
- No tool or alias conflates the marketing partner with `npc-prairie`.

## §3 specific checks

- Catalog values match the prompt exactly.
- `npc-prairie` is a distinct competing farm, not the co-op.
- `coop_contract` reachable once membership exists (`PRECONDITION_FAILED` + `enablingTool: join_coop` otherwise).

## Findings raised here

- None beyond those in `findings-and-fixes.md`.
