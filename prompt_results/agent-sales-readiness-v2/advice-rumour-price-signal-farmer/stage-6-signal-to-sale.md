# Stage 6 - Signal to sale

Can the agent act on a signal and realize a different sale price?

**Verdict: Functional, capped at 1% and limited to `sell_spot`.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Delivered signal | staged at Night, expired by the decision clock | `src/farmbench/engine/market-advice.ts:357-430` |
| Sale decision | resolves a persisted signal by `signalRef`; unknown/stale rejected | `src/farmbench/engine/market-advice.ts:490-512` |
| Price multiplier | bounded drift between signal value and engine quote, cap 100 bps | `src/farmbench/engine/market-advice.ts:526-548` |
| Cap constant | `ADVICE_SALE_PRICE_CAP_BPS = 100` | `src/farmbench/engine/market-advice.ts:68` |
| Sale caller | `sell_spot` applies it to the effective price and echoes the cap | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:697-715` |
| Subject gate | price advice must match the sold crop | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:174-193` |
| Other channels | elevator/direct/contract tools do not import the multiplier | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` is the only caller |

## Trace

The chain is real and state-derived: `get_advice` stages a request, Night
delivers a `PriceSignal`, `sell_spot` accepts only a `signalRef` (never a value
or multiplier), checks freshness and subject, and applies at most ±1% to the
engine quote. The memo records the signal reference. Because the cap is 1%,
the maximum economic edge is small compared with grade or standing effects,
and the elevator/direct/contract paths ignore signals entirely.

## What works

- A non-cosmetic, bounded, anti-mint sale effect: caller can only name a
  persisted signal.
- Stale or mismatched signals are refused with structured codes.

## What is broken

- The edge is one-channel and 1%-capped (AR-2, Low).

## Fix

Either raise the cap with calibration evidence or extend the same bounded
multiplier to the other sale channels so advice is consistent across outlets.

## Evidence class

source-verified.
