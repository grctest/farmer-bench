# Stage 7 - Caller-price rejection

Is a caller-supplied signal price rejected in favour of the engine-derived
quote?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Sale price | engine quote; no caller price field | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:274-282` |
| Caller cap | any caller mark capped at twice the authoritative quote | `src/farmbench/engine/markets.ts:763-814` |
| Signal ref | resolved from persisted state only | `src/farmbench/engine/market-advice.ts:475-498` |
| Basis/HTA | applied value derived from signal and engine price | `market-advice.ts:577-656` |
| Forged values | never read from caller | `markets.ts:487-545` |

## Trace

The caller may pass `signalRef` but not the signal's value, band, accuracy or
multiplier. `adviceSaleDecision` looks the ref up in `deliveredSignals` and
rejects unknown or expired refs. The multiplier is computed by the engine.

## What works

- No caller-supplied advice value can move a price.
- Unknown/stale refs fail with specific codes (`UNKNOWN_ID`, `STALE_ADVICE`)
  before state changes.

## What is broken

- Nothing material.

## Evidence class

source-verified.
