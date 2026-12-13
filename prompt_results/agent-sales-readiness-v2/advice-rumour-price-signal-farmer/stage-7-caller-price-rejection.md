# Stage 7 - Caller-price rejection

Is a caller-supplied signal price rejected in favour of the engine-derived
quote?

**Verdict: Functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Signal input | `sell_spot` accepts only `signalRef` | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:155-193` |
| Resolution | signal looked up in persisted state, freshness and cap re-derived | `src/farmbench/engine/market-advice.ts:490-548` |
| Cap clamp | caller cap can only tighten the published 100 bps | `src/farmbench/engine/market-advice.ts:551-558` |
| Sale price args | finished-good price keys rejected/echoed | `src/farmbench/tools/registry/markets.ts:141-149`, `src/farmbench/tools/input-schema-fallbacks.ts:770-780` |
| Dispatcher echo | source-derived price args echoed as `ignoredArgs` | `src/farmbench/runner/dispatcher.ts:162-188` |

## Trace

The advice multiplier is computed from the persisted signal value and the
engine quote; nothing the caller passes can set it. A caller-supplied
`priceCents` on the sale is rejected or echoed, and an unknown `signalRef`
returns `UNKNOWN_ID`/`STALE_ADVICE` before any cash moves.

## What works

- No caller mark reaches settlement through the advice path.
- The cap is server-owned and clamped.

## What is missing

- Nothing for this stage.

## Fix

None.

## Evidence class

source-verified.
