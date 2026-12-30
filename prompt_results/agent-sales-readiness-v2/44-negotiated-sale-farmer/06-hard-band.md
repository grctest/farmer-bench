# 06 — Hard band

**Question.** Does `negotiatedSalePriceWithinBand` reject an out-of-band or caller-supplied price?

**Answer.** Yes — the band is a real pre-settlement gate, but it is anchored on a grade-blind mark.

## Source trace

- `src/farmbench/engine/negotiation.ts#negotiatedSaleBand`: `minCents = floor(mark × 0.5)`, `maxCents = ceil(mark × 2)`; returns `null` for a non-positive/non-finite mark (fail-closed).
- `src/farmbench/engine/negotiation.ts#negotiatedSalePriceWithinBand`: rejects unsafe/non-positive prices, then checks `minCents ≤ priceCents ≤ maxCents`.
- Caller: `settle_negotiated_sale` computes `markCents = marketPrice(market, marketCrop(lot.productId)) || lot.valueCents / lot.quantity`, then gates the agreed price **before** any ledger write. On rejection:
  - code `VALIDATION_ERROR`, data `{ agreedPriceCents, marketMarkCents, reason: 'agreed price is outside the published engine-mark band', enablingTool: 'reopen_negotiation' }`;
  - the accepted session is rewritten to `status: 'refused', note: 'out_of_band'` so `reopen_negotiation` can recover it (accepted sessions cannot otherwise reopen).
- Caller-supplied price is not part of the gate at all: the gate reads `negotiationAgreedPriceCents(session)`, not the argument. Even an in-band caller price cannot move payment.

## Probe evidence (seed 1)

`probes/probe-negotiation-loop.output.txt` section 7 — a forged accepted session with a farmer offer of `mark × 10 = 4600` (mark 460):

- settle → `VALIDATION_ERROR`
- data: `agreedPriceCents: 4600`, `marketMarkCents: 460`, `reason` above, `enablingTool: 'reopen_negotiation'`
- forced session status after rejection: `refused out_of_band`
- cash unchanged: `true`
- And the normal in-band settlement (300 against mark 460, band 230–920) passed and paid.

## Defect

**F-01 — grade-blind mark (high).** The band's mark is `marketPrice(market, marketCrop(lot.productId))` — the flat commodity mark. For a US No. 3 lot the engine's own grade-adjusted quote (`spotQuoteForLot`) was **437 c/bu**, the negotiation mark was **460**, and the agreed settlement was **515 c/bu** (`probes/probe-observation-and-grade.output.txt`) — 17.8% above the grade-adjusted spot quote and above the 2× band floor that a `437` mark would imply (437 → band max 874, so still in band, but the price is *above* the grade-adjusted mark by 18%). The negotiation path is the only sale route that ignores the lot's grade discount, so an agent holding a downgraded lot is better off negotiating than selling spot. Fix in `findings-and-fixes.md` (F-01).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **pass for the band gate; fail for the mark basis**

