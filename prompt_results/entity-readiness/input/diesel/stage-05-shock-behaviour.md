# Stage 5: Shock behaviour

## Evidence matrix

| Gate | Observation | Symbol (file:line) | Evidence class |
| --- | --- | --- | --- |
| Expiry predicate | expired when past end year/day | `engine/supply-shocks.ts:80-85` | source-verified |
| Active filter | `status==='active' && !expired` | `supply-shocks.ts:88-96` | source-verified |
| Expire transition | flips status to `expired` | `supply-shocks.ts:99-108` | source-verified |
| Price multiplier | active shocks only, floored at 1 | `supply-shocks.ts:112-123` | source-verified |
| Rationing | tightest active cap | `supply-shocks.ts:142-154` | source-verified |
| Diesel quote | calls `activeSupplyShocks` then multiplier | `engine/machinery.ts:1337-1345` | source-verified |
| Order rationing | `placeInputOrder` uses active shocks | `engine/input-market.ts:727-750` | source-verified |

The quote path filters to active, unexpired shocks before applying the multiplier, so an expired shock cannot keep taxing later quotes even if the status field has not yet been flipped. Rationing uses the same active list.

**Stage 5 verdict: Fully functional.**
