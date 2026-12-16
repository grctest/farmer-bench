# Stage 6 — Signal-to-sale

**Question:** can the agent act on a signal and realize a different sale price?

## What the source shows

- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  accepts `signalRef`; it resolves through
  `src/farmbench/engine/market-advice.ts#adviceSaleDecision` and refuses an
  unknown, stale or wrong-crop reference before any cash moves
  (`ADVICE_SUBJECT_MISMATCH`, `STALE_ADVICE`).
- `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` is 100 (1%),
  and `#adviceSalePriceMultiplier` applies the bounded shift:
  `#adviceBoundedMultiplier(observation.value, enginePriceCentsPerUnit, capBps)`.
  The engine quote is the anchor; the applied signal is echoed in the ledger
  memo (`#adviceSaleMemo`).
- Non-price topics return a multiplier of exactly 1.

## Verdict

**Works, with a tight cap.** A fresh price signal really changes the executed
price, but by at most ±1%. Given a market_analyst read costs 50,000 cents, the
expected edge is likely far below the fee unless the agent's lot is large. This
is F1.

## Evidence

Source-verified: `tools/registry/markets-tool-sell-spot.ts`,
`engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`, `#adviceSalePriceMultiplier`.
