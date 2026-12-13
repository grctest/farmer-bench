# Stage 5 - Weight advice

Does `manage_markets action=weight` support the cattle/hog species aliases and `weightKg`, change a real timing decision (or clearly advise), and never invent a price or bypass a gate?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_markets action=weight species weightKg` | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | - | - | - | `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` | source-verified |
| Advice | - | `weightClassAdvice` returns weight class and timing advice from herd/avg weight | reads herd weight | informational result | - | same | source-verified |
| Price invention | - | no price field in the advice result; no ledger mutation | - | - | - | same | source-verified |
| Gate bypass | - | advice is a `markets` read path with no mutation; sale gates are only in the sale handlers | - | - | - | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Timing decision | - | the advice is advisory text; the sale handlers price weight class themselves (`processorWeightBounds`, `market-sale-paths.ts#qualityAdjustedPriceCents`) | - | - | - | `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` | source-verified |

## Assessment

The advice is clearly advisory: it cannot set a price, mutate state or bypass a gate. It is not the settlement authority - the sale paths re-derive weight bounds and quality prices from state. No finding at this stage.
