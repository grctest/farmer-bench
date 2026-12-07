# Stage 7 - Caller-price rejection

Is a caller-supplied forecast price rejected in favour of the engine-derived
close?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Forecast value | caller's estimate, by design - not a sale price | `src/farmbench/engine/marketing-plan.ts:331-421` |
| Actual at verification | engine close, never the submitted value | `marketing-plan.ts:480-488` |
| Sale price | engine quote; caller mark capped | `src/farmbench/engine/markets.ts:763-814` |
| Advice-led sale | persisted signal ref, not caller value | `src/farmbench/engine/market-advice.ts:475-523` |

## Trace

The submitted `value` is the agent's forecast, which is the whole point of the
tool; it is never used as a price. Verification compares it to the engine close.
At a sale, the realized price comes from `pricesCents` and cannot be set by the
caller beyond the published cap.

## What works

- A forecast cannot be mistaken for a quote.
- Sale settlement is independent of any caller-supplied price.

## What is broken

- Nothing material.

## Evidence class

source-verified.
