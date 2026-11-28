# Stage 7 — No-mint invariant

Design intent: `invariants` and `finance#Ledger` require cash to appear only with a matching asset leaving.

**Status: cash is always backed by inventory; one engine-level price lever remains. (source-verified)**

`sellSpotLot` (`src/farmbench/engine/markets.ts:794-928`) is the spot-path cash writer:

- Validates positive whole-cent price and quantities (`:815-827`).
- Resolves the authoritative quote and refuses an unpriced crop (`:838-848`).
- Caps price at 2× quote and forces sample-grade lots to the quote (`:849-856`).
- Computes `grossRevenueCents = paidQuantity × settlementPriceCents`, subtracts drying fee, debits `cash`/`receivables` and credits `crop_sales` (`:857-904`) in a balanced `postLedgerEntry` (`:905-910`).
- Consumes exactly `quantity` from the named lot via `consumeInventoryQuantity` (`:870`).

Tool friction posts an extra `marketing`/`cash` pair (`markets-tool-sell-spot.ts:649-675`) that only reduces cash. Committed artifact: `docs/reference/scripted-year-baseline.json` records `pulse_grain_sale` (seed 1) with `sell_spot OK` and balanced ledger (**committed-artifact**, not a probe run here).

**Finding (medium, source-verified):** the 2× tolerance at `markets.ts:849-856` lets a direct `sellSpotLot` call credit more cash than the quote while consuming the same inventory. The dispatcher tool blocks this, so no public-tool caller can exploit it, but the invariant is not engine-wide. Fix: settle unconditionally at the authoritative quote.

Live chain: `sell_spot` (`:613-635`) → `sellSpotLot` → `spotQuoteForLot` → `postLedgerEntry`/`consumeInventoryQuantity`.
