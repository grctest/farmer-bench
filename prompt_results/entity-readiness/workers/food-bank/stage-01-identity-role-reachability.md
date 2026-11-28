# Stage 1 — Identity, role and reachability

**Verdict: Fully functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbour-foodbank` kind `food_bank`, 3.1 km south, standing 50 | `src/farmbench/catalog/data/community/neighbours.json:62-71` | source-verified |
| Unique-id validation on load | `src/farmbench/catalog/community.ts:39-71` | source-verified |
| `findNeighbour` resolves by id | `src/farmbench/engine/community.ts:222-227` | source-verified |
| `get_community` exposes it | `src/farmbench/tools/registry/community.ts:357-368` | source-verified |
| `donate` provider-visible | `src/farmbench/tools/registry.ts:194,736-738`; `community.ts:1195-1201` | source-verified |
| `counterpartyKindForNeighbour` = `food_bank` | `src/farmbench/engine/community.ts:100-106` | source-verified |

## Complete trace

- Catalog loads once; `createNeighbourState` persists standing/flags; `get_community` reports distance/bearing/kind/band.
- Donation route restricted to `DONATION_COUNTERPARTY_KINDS`; the generic sale route is not (FB-01/NB-01).
- Reputation key `neighbour:<id>` seeded (`scenario.ts:589-593`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Identity/kind/distance/standing match prompt — yes. No alias collapses food bank into a sale channel in the donation tool — yes; but generic trade has no gate (FB-01).

## Findings raised here

- FB-01 (High), NB-01 (Medium).
