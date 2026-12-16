# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the information advantage
landing in cash, receivables, NAV or buyer standing, or is the advice layer
cosmetic?

## What the source shows

- A price-signal sale settles through `sellSpotLot` with the bounded multiplier,
  posting real cash to `cash`/`crop_sales`; the memo records the applied signal.
  So the effect is real, at most ±1% of the quote.
- Advice costs are real cash outflows when the source is paid, and owner hours
  are charged. Rumours post nothing.
- Signals expire after 3 days, and only one signal per topic/crop is retained as latest.
- There is no committed `--seed 1` artifact measuring advice-timed versus
  untimed proceeds, and no targeted probe was run here.

## Verdict

**Works, evidence gap.** The mechanics settle real money; the economic claim
("advice improves sale timing") is unproven and the 1% cap suggests the paid
sources are usually negative-EV unless the sold lot is very large (F1).

## Evidence

Source-verified: `engine/market-advice.ts#adviceSalePriceMultiplier`,
`tools/registry/markets-tool-sell-spot.ts`, `engine/markets.ts#sellSpotLot`.
Committed-artifact: `lat.md/information-programs.md` "Advice and rumours".
Runtime-probed: none.
