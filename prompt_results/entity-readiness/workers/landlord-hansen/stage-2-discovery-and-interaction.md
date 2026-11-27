# Stage 2 — Discovery and interaction

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `get_community`/`get_reputation` registry entries | `src/farmbench/tools/registry/community.ts:289,357` | source-verified |
| `trade_with_neighbour` generic interaction | `src/farmbench/tools/registry/community.ts:720-756` | source-verified |
| `findNeighbour` id resolution | `src/farmbench/engine/community.ts:222-227` | source-verified |
| `get_drift_risk` tool | `src/farmbench/tools/registry/community.ts:1629-1660` | source-verified |

## Complete trace

- `get_community` returns every neighbour with band/distance/bearing/flags; `get_reputation("neighbour:<id>")` returns score/band/complaints/kind/counterpartyKind.
- The only general neighbour exchange tool is `trade_with_neighbour` (buy/sell at standing-adjusted price), with no kind allow-list (NB-01).
- Spatial/lease seam resolves through `landlordReputationKey`, not a neighbour id; negotiation seam uses the generic key (LH-01).
- Lease/processor/regulator/input-supplier interactions use their own tool families, not specialised to this id.

## §3 specific checks

- The entity can be discovered through a public read tool.
- A documented interaction can be initiated, but not one specific to this neighbour (NB-01 / helper gaps).
- No hidden prerequisite requires a forged id.

## Findings raised here

- NB-01 (Medium)
