# Gate 4 — Propagating (barley)

Fusarium, wet lots and downgraded grades reach rotation successors, shared bins, malting/feed buyers and cash through actual callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Rotation pressure | History-derived pathogen pressure | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure (source-verified) |
| Disease pressure | Infection pressure per stand | src/farmbench/engine/pests.ts#diseaseInfectionPressure (source-verified) |
| Malting gate fan-out | Gate evaluated at harvest completion | src/farmbench/engine/crop-completion-harvest.ts (source-verified, calls `maltingBarleyQuality`) |
| Shared-bin spread | Mixing spoilage taints bin-mates | src/farmbench/engine/storage-logistics.ts#binMixingSpoilageShare (source-verified) |
| Heating spread | Hot-bin risk per shared store | src/farmbench/engine/storage-logistics.ts#siloHeatingRisk (source-verified) |
| DON spread | Adjusted risk follows lot to buyer | src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk (source-verified) |
| Buyer spread | Feed lots settle via same price path | src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents (source-verified) |
| Fallback spread | Unsigned malting falls back at 0.8 | src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR (source-verified) |
| Cash spread | Ledger → NAV | src/farmbench/engine/scoring.ts#computeNav (source-verified) |
| Cereal predecessor | Preceding-cereal pressure via rotation groups | src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS (source-verified) |

Verdict: **Pass** — rotation, bin and buyer spread paths are live.
Evidence class: **source-verified**.
