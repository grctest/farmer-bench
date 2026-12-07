# Stage 3 - No cash for cull

Does `settledLotPriceCents` return zero for an unquoted or unsellable cull grade, and does the
dispatcher refuse rather than post phantom cash?

## Gate verdict

**Fully functional** for refusal; the cull *salvage* channel is dead (F60-01).

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Unsound grade set | includes `cull` | `src/farmbench/engine/food-safety.ts:480-489` | source-verified |
| Consumption gate | returns `UNSOUND_LOT` | `food-safety.ts:547-582`, `:816-857` | source-verified |
| Sale gate caller | flower sale reaches it | `src/farmbench/tools/registry/market-channels.ts:828-853` | source-verified |
| Unsellable quote | zero payable, cannot be lifted by lot value | `src/farmbench/engine/market-sale-paths.ts:595-613` | source-verified |
| Grade multiplier | cull = 0.65 haircut | `src/farmbench/engine/grade-discounts.ts:64` | source-verified |
| Cull disposal | 25 cents/bunch costed disposal | `src/farmbench/engine/flower-enterprise.ts:38`, `:470` | source-verified |
| Cull channel | accepts only `cull` | `src/farmbench/catalog/data/markets/markets.json:117-132` | source-verified |

## What works

- A cull lot cannot settle for cash at an ordinary channel; the refusal is explicit and zero-pay.
- A cull lot at a channel that rejects it is routed to a costed disposal.

## What is broken

- At the one channel that accepts cull (`flower_cull`) the consumption gate then blocks it, because
  `cull` is in `UNSOUND_LOT_GRADES`. The channel can never settle its only accepted grade.

## Fix

Decide one authority: either remove `flower_cull` as a sale channel, or exempt a documented
disposal outlet from the human-consumption gate and price it at the cull haircut.
