# Band enforcement

**Verdict: guarded on arithmetic; rejection code is generic (OPEN finding).**

## Intent

`lat.md/enterprise-economics.md#Options and negotiation` publishes a 0.5×–2× engine-mark band; `lat.md/error-model.md#Tool result codes` requires stable, registered rejection codes.

## Reality (source-verified)

- `src/farmbench/engine/negotiation.ts:110-128` — `NEGOTIATED_SALE_MAX_PRICE_MULTIPLE = 2`, `MIN = 0.5`; `negotiatedSalePriceWithinBand(mark, price)` requires finite positive mark, safe-integer positive price, and `price ∈ [max(1,floor(mark*0.5)), ceil(mark*2)]`.
- `src/farmbench/tools/registry/advanced-systems.ts:599-609` — `settle_negotiated_sale` computes the mark from persisted market/lot state and returns `{code:'VALIDATION_ERROR', reason:'agreed price is outside the published engine-mark band'}` before any cash/lot mutation; caller `priceCents` is ignored.
- `src/farmbench/tools/tool-codes.ts` — a search this pass found no `PRICE_OUT_OF_BAND`/negotiation-band literal; canonical/handler/domain sets still lack a dedicated code (`WAGE_OUT_OF_BAND` and `ROOT_STORAGE_SETTING_OUT_OF_BAND` exist but are unrelated).

## Observed

Arithmetic re-verified by direct read (unchanged from prior pass): `negotiatedSalePriceWithinBand(50000, price)` → `5000` (0.1×) `false`, `25000` (0.5×) `true`, `50000` `true`, `100000` (2×) `true`, `500000` (10×) `false`. A lowball 0.1× offer is accepted at offer time for a `farmer_sells` session; the settlement band is the effective backstop.

## Classification

**Guarded** on the economic gate. The generic `VALIDATION_ERROR` is a Medium finding in `findings-and-fixes.md`.
