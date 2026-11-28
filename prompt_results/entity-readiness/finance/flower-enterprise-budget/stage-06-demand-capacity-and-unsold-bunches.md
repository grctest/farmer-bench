# Stage 06 — Demand capacity and unsold bunches

Verify a demand/capacity gate limits sellable bunches and observation discloses headroom. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Capacity | markets.json:91-98 `florist_direct` capacity_unit `bunch` | source-verified | published |
| Gate | market-channels.ts buyer/capacity gate | source-verified | live |
| Fallback | timing-curves.ts:1036 `CONTRACT_FALLBACK_FACTOR=0.8`; `contractSettlementMode` | source-verified | live |
| Observation | no demand headroom field in buildObservation | source-verified | FBE-03 |

## End-to-end trace

- **Exposed**: sale channels
- **Reachable**: buyer capacity enforced
- **Executed**: over-capacity sale rejected or falls back
- **Effective**: no cash minted for unsold bunches
- **Observable**: headroom not disclosed before cutting (FBE-03)
- **Settled / durable**: unsold lots still incur holding cost
- **Repeatable**: second cycle capacity resets

## Verdict

Partially functional. Finding: FBE-03 (High).
