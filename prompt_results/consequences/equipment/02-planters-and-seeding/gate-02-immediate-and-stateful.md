# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `plant_field` / `create_planting_work_order` |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder` |
| Engine mutation | `crop-completion.ts#applyPlantCompletion` writes `field.cropStand` with `populationFactor = effectData.populationFactor * (1 - seedErrorPct) * transplantHealthFactor * frost-adjust`, `seedQuality = baseSeedQuality * (1 - unevenEmergencePenalty)`; stamps variety/yield/maturity traits; consumes the seed lot. |
| Persisted state | stand, seed inventory, planting fitness, `seedbedPrepared`/`seedbedQuality`, compaction written at planting. |
| Observation | result carries stand fields; `pendingInputs` for undelivered seed. |
| Recovery | replant after a failed thin stand (`replantTriggered`), reseed. |
| Buyer/disposal gate | the eventual lot carries the stand's provenance. |
| Ledger/NAV | seed expense posts once at first bind; growing-crop NAV from `crop-valuation.ts`. |
| Exact source symbol | `crop-completion.ts#applyPlantCompletion` |
| Evidence class | source-verified |

**Verdict: PASS.** First material effect is persisted stand state, not a notice.
