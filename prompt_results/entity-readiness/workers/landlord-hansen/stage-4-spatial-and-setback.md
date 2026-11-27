# Stage 4 — Spatial and setback interaction

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `neighbourIsDriftExposed` kind/flag/distance gates | `src/farmbench/engine/community.ts:550-568` | source-verified |
| `driftComplaintRisk` distance/bearing weighting | `src/farmbench/engine/community.ts:571-609` | source-verified |
| Work-order buffer from nearest sensitive neighbour distance | `src/farmbench/tools/work-order-planning.ts:454-457,491` | source-verified |
| `get_drift_risk` tool | `src/farmbench/tools/registry/community.ts:1629-1660` | source-verified |

## Complete trace

- `driftComplaintRisk` weights sensitivity, proximity 1/(1+dist²), and wind/bearing alignment.
- Work-order planning derives a buffer from `nearestSensitiveNeighbour(state).distanceKm`.
- `get_drift_risk` publishes risk; `get_community` publishes the spatial flags.
- Evidence: source-verified.

## §3 specific checks

- `landlordReputationKey` resolves the named lessor for lease/rent/NAV, and `counterpartyKind` classifies it `landlord`.
- Negotiation opening reads the generic `landlord` key, so the named standing does not reach negotiation terms (LH-01).
- The named lease carries conservation restrictions with a ledger clawback that is cash-capped (LH-02).

## Findings raised here

- NB-02 (Low)
