# Stage 3 — Standing as gating credential and buyer standing

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `COUNTERPARTY.coop/coopContract` | `src/farmbench/engine/reputation.ts:38-40` | source-verified |
| `adjustNeighbourStanding` bounded | `src/farmbench/engine/community.ts:460-484` | source-verified |
| `getBuyerStanding` blend | `src/farmbench/engine/buyer-standing.ts:63-108` | source-verified |
| `counterpartyKind` coop classification | `src/farmbench/engine/negotiation.ts:31-38` | source-verified |

## Complete trace

- `get_reputation("neighbour:neighbour-coop")` returns neighbour standing/band; `getBuyerStanding("coop_contract")` blends reputation with delivery standing and regulator factor.
- `mirrorNeighbourStanding` writes neighbour record and `neighbour:<id>` reputation together; default writes `COUNTERPARTY.coopContract` (`coop-system.ts:261-272`).
- Contract handler reads standing-derived premium and blacklist from state, not caller labels.

## §3 specific checks

- Buyer standing is reported, bounded and persisted; no caller-supplied score path found.
- Two authorities are mirrored but not numerically identical (CR-01).
- Distinct NPC classification prevents competitor receiving member terms.

## Findings raised here

- CR-01 (Medium)
