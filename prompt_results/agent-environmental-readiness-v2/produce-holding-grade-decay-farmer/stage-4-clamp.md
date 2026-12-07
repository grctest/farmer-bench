# Stage 4 - Clamp

Does a cool, humid clamp reduce the multiplier enough to preserve a premium grade?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `hold_produce` takes temperature/RH; `store_root_crop` takes clamp condition. |
| Reachable | Yes | Both are registered storage actions. |
| Executed | Source-verified | `produceHoldingLoss` temperature/RH terms; root clamp multiplier. |
| Effective | Yes | Cool/humid conditions reduce computed loss; warm/wet/frozen clamps raise root loss. |
| Observable/recoverable | Yes | Recorded conditions are persisted and returned; they can be corrected. |
| Settled/durable | Yes | The Night pass reads the persisted conditions. |
| Repeatable/economical | Yes | Conditions are recorded once and applied each Night. |

## Per-stage trace

- **Tool/schema:** `hold_produce` (`temperatureC`, `relativeHumidityPct`); `store_root_crop` (`temperatureC`, `relativeHumidityPct`, `clampCondition`, `clampHoldDays`, `ventilationOn`); `configure_root_store` for later corrections.
- **Registration/availability:** storage domain, `M/A/E` (`src/farmbench/tools/registry/storage.ts:2202-2210`, `2504-2512`, `2601-2609`).
- **Handler:** produce `produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts:753`); root `advanceStoredCropQuality` at `1443-1467`.
- **Engine mutation:** for produce, `chill`, `heat`, `dry` and `wet` add bounded loss shares scaled by `timeFactor`; for roots, `monthlyLoss` is multiplied by `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER[clampCondition]` (`protected` 1, `warm` 1.8, `wet` 2.4, `frozen` 3) and by cellar condition/ventilation (`src/farmbench/engine/crop-quality.ts:766-786`, `1443-1467`).
- **Scheduler/Night caller:** Night agronomy pass.
- **Persisted state/invariants:** `holdingTempC`, `holdingRhPct`, `clampCondition`, `clampHoldDays`, `ventilationOn` live on `storageQuality`; `clampHoldDays` is validated 10-30 days and `clampCondition` is a closed enum (`src/farmbench/tools/registry/storage.ts:2252-2266`, `2329-2346`).
- **Observation/alert:** storage rows publish holding temperature/RH and ventilation; root rows publish clamp/holding fields.
- **Ledger/NAV:** the resulting loss reaches NAV; see the ledger caveat in Stage 3.
- **Source symbols:** `produceHoldingLoss`; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`; `rootCellarConditionMultiplier`.
- **Evidence class:** source-verified.

## What works

The multiplier is physical, not advisory. A cooler, more humid hold lowers the computed produce loss, and a protected clamp is materially better than warm, wet or frozen for root lots. The inputs are validated and persisted, so the Night pass sees the agent's actual recorded conditions.
