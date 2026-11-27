# Band enforcement

**Verdict: guarded on arithmetic; code is generic.** Out-of-band offers cannot settle, but the rejection code is not specific.

## Intent

`lat.md/enterprise-economics.md#Options and negotiation` publishes a 0.5×–2× engine-mark band; `lat.md/error-model.md#Tool result codes` requires stable, registered rejection codes.

## Reality (source-verified)

- `src/farmbench/engine/negotiation.ts:110-127` — `NEGOTIATED_SALE_MAX_PRICE_MULTIPLE = 2`, `MIN = 0.5`; `negotiatedSalePriceWithinBand(mark, price)` requires finite positive mark, safe-integer positive price, and `price ∈ [max(1,floor(mark*0.5)), ceil(mark*2)]`.
- `src/farmbench/tools/registry/advanced-systems.ts:595-610` — `settle_negotiated_sale` computes the mark from the persisted market/lot and returns `{code:'VALIDATION_ERROR', reason:'agreed price is outside the published engine-mark band'}` when the band fails, before any cash/lot mutation; caller `priceCents` is ignored (`:611`, description at `:537`).
- `src/farmbench/tools/tool-codes.ts:31-52` canonical set has no `PRICE_OUT_OF_BAND`; `VALIDATION_ERROR` is a generic shape/validation code (`:32`), and `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` contain no negotiation-band-specific literal.

## Observed (runtime-probed)

`negotiatedSalePriceWithinBand(50000, price)`:

| offer multiple | price | result |
|---|---|---|
| 0.1× | 5000 | `false` |
| 0.5× | 25000 | `true` |
| 1× | 50000 | `true` |
| 2× | 100000 | `true` |
| 10× | 500000 | `false` |

## Classification

**Guarded** on the economic gate. A lowball 0.1× offer is accepted by `submitNegotiationOffer` for a `farmer_sells` session (`negotiation.ts:421-434`), so the *settlement* band is the effective backstop; its generic `VALIDATION_ERROR` is recorded as a Medium finding in `findings-and-fixes.md`.
