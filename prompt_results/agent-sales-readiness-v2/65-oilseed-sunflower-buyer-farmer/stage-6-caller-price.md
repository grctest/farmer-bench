# Stage 6 — Caller-price rejection

Intent: a forged caller price or unit must be rejected in favour of the engine ¢/lb quote (`lat.md/events-markets#Markets and prices`, `lat.md/enterprise-economics#Chains and sale paths`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1, with forged `price`/`unit` arguments. **Observed ledger delta:** none observable for either variant (injected `EIO`); no forged-input result is fabricated. Source-verified below.

**Source symbols inspected:** `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118`), `tools/input-schema-fallbacks.ts:258`, `markets-tool-sell-spot.ts:95`, `market-channels.ts:691-699`, `settledLotPriceCents` (`market-sale-paths.ts:205-290`), `marketPriceUnit` (`markets.ts:228-240`).

- Caller price keys are collected into `ignoredArgs` by `sell_spot` (`markets-tool-sell-spot.ts:95`) and direct channels (`market-channels.ts:691-699`); the quote comes from `marketPrice(market, crop)` or the channel-derived `directSalePriceCents` (`:928`).
- The unit is likewise state/catalog-derived: `channelSaleUnit` (`:466-471`) and `marketPriceUnit` (`markets.ts:228-240`). A caller `unit: 'bu'` cannot reprice an `lb` lot; a named lot with a mismatched unit is rejected (`market-channels.ts:497-515`).
- A caller cannot raise cash via a forged lot value: `settledLotPriceCents` caps booked value at the graded quote (`market-sale-paths.ts:270-281`) and a zero quote stays zero (`:221-229`).

**Verdict:** `works` — caller price and unit cannot set settlement.

**Findings:** none functional; the authoritative *base* price itself is F-01/F-02.
