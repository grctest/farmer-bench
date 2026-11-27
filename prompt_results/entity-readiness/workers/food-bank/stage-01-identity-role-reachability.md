# Stage 1 — Identity, role and reachability

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| neighbour-foodbank kind food_bank, 3.1 km south, standing 50 | `src/farmbench/catalog/data/community/neighbours.json` | source-verified |
| `findNeighbour`/`get_community` | `src/farmbench/engine/community.ts:222-227; src/farmbench/tools/registry/community.ts:357-367` | source-verified |
| `DONATION_COUNTERPARTY_KINDS=[food_bank,town]` | `src/farmbench/engine/community.ts:88-91` | source-verified |
| `counterpartyKindForNeighbour` | `src/farmbench/engine/community.ts:99-106` | source-verified |

## Complete trace

- Catalog loads once with unique-id assertion (`catalog/community.ts:9-71`).
- `donate` is phase M/A/E, registered once and provider-visible.
- Inside `donate` the food bank is classified `food_bank`, not buyer/coop.
- A sibling tool (`trade_with_neighbour`) does not enforce the same boundary (FB-01).

## §3 specific checks

- Identity values match the prompt exactly.
- The donation outlet is reachable through `communityToolEntries`.

## Findings raised here

- FB-01 (High)
