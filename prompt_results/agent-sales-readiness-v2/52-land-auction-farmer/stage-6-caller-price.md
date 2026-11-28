# Stage 6 — Caller price

Caller-supplied price keys are ignored and echoed; the agent's bid is the only legitimate caller input.

**Verified `[SV][RP]`.** `land-auctions.ts:315-319` collects `priceCents`, `purchasePriceCents` and `salePriceCents` into `ignoredArgs`; the actual `bidCents` is read from `bidCents`/`bidCentsPerAcre`/`bid` at `:320-335` and must be positive. Seed-1 probes with `priceCents:999999` echoed `ignoredArgs:['priceCents']` on below-reserve, outbid and winning outcomes. A sale win prices from `Math.round(bidCents)` plus `parcelClosingCostsCents` (`:489-491`), never from the caller price keys.

**Fix.** None.
