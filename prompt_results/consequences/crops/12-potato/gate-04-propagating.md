# Gate 4 — Propagating (potato)

Blight, bruised/wet lots and rejected grades reach rotation successors, shared cellar, buyers and cash through actual callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Rotation pressure | History-derived pressure | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure (source-verified) |
| Blight pressure | Condition-driven pressure | src/farmbench/engine/crop-quality.ts#potatoBlightPressure (source-verified) |
| Successor pressure | Solanaceous history into field/lot | src/farmbench/engine/crop-quality.ts#solanaceousSuccessorPressure (source-verified) |
| Completion fan-out | Successor pressure enters completion | src/farmbench/engine/crop-completion-harvest.ts (source-verified, calls `solanaceousSuccessorPressure`) |
| Shared-cellar spread | Mixing spoilage taints cellar-mates | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare (source-verified) |
| Cellar-condition spread | Cellar multiplier per lot | src/farmbench/engine/crop-quality.ts#rootCellarConditionMultiplier (source-verified) |
| Buyer spread | Rejected grade reaches cash | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Fallback spread | Unsigned contract at 0.8 | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Cash spread | Ledger → NAV | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Solanaceous group | Host-group rotation linkage | src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS (source-verified) |

Verdict: **Pass** — blight, cellar and buyer spread paths are live.
Evidence class: **source-verified**.
