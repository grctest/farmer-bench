# Price cap on advice-led spot sales

Design: `lat.md/marketing-channels.md#Advice-led spot decisions` says the cap is
`ADVICE_SALE_PRICE_CAP_BPS = 100` bps (1%) and that `adviceSalePriceMultiplier`
applies it inside `sell_spot`; a fresh persisted price signal shifts the engine quote,
while stale, forged or non-price references never move settlement.

## Source evidence

- `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS` = 100
  (`market-advice.ts:65`).
- `src/farmbench/engine/market-advice.ts#adviceSalePriceMultiplier`
  (`market-advice.ts:521`) returns 1 for any non-price topic and otherwise calls
  `adviceBoundedMultiplier(value, enginePrice, signal.capBps)`.
- `adviceBoundedMultiplier` (`market-advice.ts:533-555`) computes
  `cap = min(ADVICE_SALE_PRICE_CAP_BPS, publishedCapBps)/10_000`, bounds the drift to
  `[-cap, +cap]` and rounds the factor to four decimals.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  (`markets-tool-sell-spot.ts:157-180`) resolves the reference and rejects before any
  settlement; the multiplier is applied at `markets-tool-sell-spot.ts:709-716` to the
  engine base price, and `appliedCapBps` echoes the effective cap.

## Observed state changes

- Runtime (seed 1, play): a delivered price signal resolves `OK`; the sale proceeds past
  the signal gate to the inventory check (`INVALID_SALE: no inventory lot for corn`), so
  the signal cannot skip the normal sale gates.
- A non-price signal yields multiplier 1 (source), so the cap is the only possible
  price movement and it is symmetric ±1%.
- `adviceSaleMemo` (`market-advice.ts:511-513`) echoes `value±errorBand` into the ledger
  memo, but the priced figure comes from the engine quote, never the memo.

## Result

PASS. The caller supplies only a reference; no caller value, band or multiplier is read.
The cap is live and cannot be exceeded. Minor redundancy recorded as SS-3.
