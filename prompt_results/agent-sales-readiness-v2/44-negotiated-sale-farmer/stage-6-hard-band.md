# Stage 6 — Hard band

**Works (source-verified).** `negotiatedSalePriceWithinBand(markCents, priceCents)` (`src/farmbench/engine/negotiation.ts:116-125`) enforces 0.5×–2× the engine mark with safe-integer/positive checks. It is called before any ledger write in `settle_negotiated_sale` (`src/farmbench/tools/registry/advanced-systems.ts:595-610`): an out-of-band agreed price returns `VALIDATION_ERROR` with `agreedPriceCents`, `marketMarkCents` and the reason "agreed price is outside the published engine-mark band". The seller cannot force a caller price through the band because settlement uses `agreedPriceCents` from the accepted session (`:559-560,625-635`), not `input.priceCents` (`:611`, reported as `ignoredPriceCents` at `:662-664`).

**Broken / missing.** No band defect; the suspected "settle accepts caller price outside band" seam is **resolved**.

**Fix.** None.

Grounding: `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/invariants.md`.
