# Stage 6 — Hard band

Question: does `negotiatedSalePriceWithinBand` reject an out-of-band or caller-supplied price?

## What works

- **source-verified** `negotiatedSaleBand(mark)` is `[floor(mark × minMultiple), ceil(mark × maxMultiple)]` with published `NEGOTIATED_SALE_MIN/MAX_PRICE_MULTIPLE` (`src/farmbench/engine/negotiation.ts:131-144`); `negotiatedSalePriceWithinBand` requires a positive safe-integer price inside it (`:147-155`).
- **source-verified** `settle_negotiated_sale` checks the agreed session price against the band before any sale (`advanced-systems.ts:695-730`), using the market mark or the lot's per-unit book value.
- **source-verified** On failure it resets the session to `refused`/`out_of_band` and returns `enablingTool: reopen_negotiation`, so the session is recoverable rather than stranded (`:700-735`).
- **source-verified** A caller `priceCents` never reaches the band check; the agreed price does.

## What is broken

- **source-verified** The band is computed from the market mark, while the negotiation's fair price and reservation were computed at session open from a possibly different base; a legitimately negotiated price can fall outside the band and be refused at settlement, forcing a reopen.
- **source-verified** There is no band preview during the negotiation, so the agent can negotiate into an un-settleable price.

Fix: publish the settlement band when the session opens (or clamp counters to it).
