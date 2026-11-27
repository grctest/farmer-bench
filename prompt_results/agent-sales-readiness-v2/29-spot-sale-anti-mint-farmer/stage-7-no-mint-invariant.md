# Stage 7 — No-mint invariant

**Status: cash is always backed by inventory; one engine-level price lever remains.**

`sellSpotLot` (`src/farmbench/engine/markets.ts:794-928`) is the single cash writer for the spot path:

- It validates positive whole-cent price and quantities (`:815-827`).
- It resolves the authoritative quote via `spotQuoteForLot` and refuses an unpriced crop (`:838-848`).
- It caps the settlement price at 2× the quote and forces sample-grade lots to the quote (`:849-856`).
- It computes `grossRevenueCents = paidQuantity × settlementPriceCents`, subtracts the drying fee, and debits `cash`/`receivables` while crediting `crop_sales` (`:857-904`) — a balanced `postLedgerEntry` (`:905-910`).
- It consumes exactly `quantity` from the named lot via `consumeInventoryQuantity` (`:870`), so cash cannot rise without a matching asset leaving inventory.

Tool-layer friction posts an additional `marketing`/`cash` pair (`markets-tool-sell-spot.ts:649-675`), which only reduces cash. The committed reference case `docs/reference/scripted-year-baseline.json:47-74` records `pulse_grain_sale` with `ledgerBalanced: true` after `sell_spot OK` (documented evidence, not a probe run here).

**Finding (medium, source-verified):** the 2× tolerance at `markets.ts:849-856` means a direct call to the publicly re-exported `sellSpotLot` with a caller price inside that band credits more cash than the authoritative quote while consuming the same inventory; NAV rises without a matching asset value. The dispatcher tool blocks this, so no public-tool caller can exploit it, but the invariant is not engine-wide. Fix: settle unconditionally at `authoritativeQuote.priceCentsPerUnit` and keep any desired premium as an explicitly engine-derived input to `spotQuoteForLot`.

Live-caller chain: `sell_spot` (`:613-635`) → `sellSpotLot` (`markets.ts:794`) → `spotQuoteForLot` (`:838`) → `postLedgerEntry` (`:905`) and `consumeInventoryQuantity` (`:870`). Source-verified, not runtime-probed.
