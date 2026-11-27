# Stage 7 — Caller-price rejection

Intent: a forged caller-supplied close must be rejected in favour of the engine quote, with attempted aliases reported ignored (`lat.md/events-markets#Markets and prices`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1, honest and forged-input variants. **Observed ledger delta:** none observable for either variant (injected `EIO` before dispatch); no forged-input outcome is claimed. Source-verified below.

**Source symbols inspected:** `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:118`), `tools/input-schema-fallbacks.ts:258`, `markets-tool-sell-spot.ts:95`, `settledLotPriceCents` (`market-sale-paths.ts:205-290`), `marketPriceForLot` (`markets.ts:548-563`).

- `IGNORED_SALE_PRICE_ARGS` is collected by `sell_spot` into `ignoredArgs` (`markets-tool-sell-spot.ts:95`) and by direct channels into their ignored set (`market-channels.ts:691-699`). The payable quote is `marketPrice(state, marketCrop)` (`markets.ts:741`) or the channel-derived `directSalePriceCents` (`market-channels.ts:928`), never a caller field.
- `marketPriceForLot` (`:548-555`) fails closed to 0 when a lot's booked unit differs from its crop's authoritative quote unit, preventing a bunch lot from consuming a bushel close.
- `settledLotPriceCents` caps any booked value at the graded quote (`:270-281`), so a forged lot value cannot lift cash either.

**Verdict:** `works` — no caller close can reach settlement.

**Findings:** none functional; runtime proof blocked (F-04).
