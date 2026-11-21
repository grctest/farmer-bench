# Stage 6 — Sale

**Question:** Does `sellFish` / `sell_fish` actually post cash, where does the price come from, and is the sale reachable through the public tool surface?

**Answer (v2):** Yes on reachability and settlement: the sale is a real double-entry posting that removes inventory and credits cash. The price is still a hard-coded engine constant — not catalog data — and the sale still bypasses every market/discovery channel. The Wave B "premiums reach cash" fix (`market-sale-paths.ts`) does not touch fish.

## Intended behavior (cite lat.md)

`lat.md/livestock-systems.md#Routine procedures` lists `[[src/farmbench/engine/animal-enterprises.ts#sellFish]]` as the last aquaculture step, with "published provisional prices." `lat.md/marketing-channels.md#Direct channels` and `lat.md/events-markets.md#Markets and prices` describe priced sale paths that settle through the ledger (`lat.md/finance.md#Ledger`). `lat.md/tool-catalog.md#Markets and logistics` notes that sale tools carry explicit rejection/redirect semantics.

## What works now (current source)

`[[src/farmbench/engine/animal-enterprises.ts#sellFish]]` (`src/farmbench/engine/animal-enterprises.ts:317-366`) is a genuine settlement:

- validates a positive safe-integer `quantityLb` (`INVALID_QUANTITY`, `:323-325`);
- selects fish lots (`productId === 'fish'`, `unit === 'lb'`), returns `INSUFFICIENT_INVENTORY` if the requested quantity exceeds available inventory (`:326-332`);
- consumes lots FIFO by mutating/removing inventory entries (`:333-342`);
- computes `revenueCents = quantityLb × FISH_CENTS_PER_LB` (180¢/lb, `:343`);
- posts a balanced ledger entry (`cash` debit / `livestock_sales` credit) and recomputes `finance.cashCents` from the ledger (`:344-351`);
- returns `{ ok, quantity, revenueCents, state }`.

The public tool `sell_fish` is registered in `[[src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries]]` (order 152, `domain: 'markets'`, `src/farmbench/tools/registry/crop-animal-expansion.ts:406-428`) with `quantityLb`. It is non-placeholder, phase `M/A/E`, visible on day 1 without a herd. Its fallback schema is `['action','quantityLb']` with `quantityLb` typed as a number via the `lb` suffix in `[[src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema]]`. No other public tool reaches `sellFish` (source-wide search confirms this); `sell_product` is livestock-product oriented and does not accept fish.

Probe (`seed: '1'`, 150 lb): returned `OK`; cash +27,000¢ and the inventory lot removed; a follow-up `sell_fish {quantityLb:1}` returned `INSUFFICIENT_INVENTORY`. There is a happy-path regression test at `tests/unit/engine/crop-animal-expansion.test.ts:329-332`.

## What is broken or missing now (current source)

1. **The "price" is not catalog data and is not provisional-registered.** `FISH_CENTS_PER_LB = 180` is a module constant in `src/farmbench/engine/animal-enterprises.ts:23`. There is no fish entry in any catalog JSON under `src/farmbench/catalog/data/`, no row in `[[src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER]]`, and no `[[src/farmbench/catalog/source-register.ts#SOURCE_REGISTER]]` binding (source-wide search of `src/farmbench/catalog/**` confirms none). The "published provisional price" in `lat.md/livestock-systems.md#Routine procedures` is therefore only a source comment. An agent cannot query a price tool, and catalog hashing/provenance (`lat.md/catalog.md#Catalog bundle`) does not capture it — changing the fish price silently changes scored runs without a catalog-hash or comparability signal.

2. **No market channel, seasonality, grade, or shock exposure.** `sell_fish` ignores `state.markets`, `seasonalMarketFactor`, supply shocks, buyer reputation, direct/CSA premiums, delivery windows, and quality discounts from `lat.md/events-markets.md` and `lat.md/marketing-channels.md`. The price is identical on day 1 and day 365, in a flood and in a drought. There is no `qualityAdjustedPriceCents` or `gradeDiscountFromPriceCents` path for fish. The sale is fully deterministic with respect to market state — acceptable for a "provisional" placeholder, but it leaves the enterprise detached from the world the rest of the farm trades in.

3. **The price is below the all-in cost, making every sale a loss.** Revenue per fingerling = 1.5 lb × 180¢ = 270¢; cost per fingerling = 200¢ stock + 100¢ feed = 300¢ (Stage 3). The sale *realizes* a −30¢/fingerling gross margin. Combined with the 50% capital haircut on the pond structure (Stage 2), no volume of fish can make the pond profitable (Stage 7).

4. **No sale feedback in observation.** There is no fish-sale line in `buildObservation` beyond generic ledger postings; the agent cannot see realized revenue per enterprise, and `get_enterprise_status` has no aquaculture summary (Stage 1). The sale works mechanically but is not attributable at a glance.

5. **No partial-sale guardrails or redirect codes.** `sell_fish` returns `INSUFFICIENT_INVENTORY` with no available-quantity hint (`src/farmbench/engine/animal-enterprises.ts:330-332`), unlike the explicit `redirect` behavior documented in `lat.md/tool-catalog.md#Markets and logistics` for `sell_product`. An agent that overshoots gets no path to a correct quantity.

## Exact fixes

- Add a `fish` product/price entry to catalog JSON plus `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` rows, and have `sellFish`/`harvestFishPond` read the price from the loaded catalog bundle (via an injected pricers object or a passed-in price) rather than a module constant, so price changes appear in catalog hashes and provenance.
- Reprice so revenue per fingerling exceeds stock + feed cost (e.g., raise `FISH_CENTS_PER_LB` to ≥ 200¢/lb; 210–240¢ gives a real buffer), with a calibration band checked by `[[src/farmbench/validity/calibration.ts#evaluateCalibrationBand]]`.
- Optionally route fish through an existing sale path (`qualityAdjustedPriceCents`, seasonal factor, buyer standing) so the enterprise participates in markets/events.
- Include `availableLb` in `INSUFFICIENT_INVENTORY` data and an aquaculture revenue line in observation/`get_enterprise_status`.

**Severity:** High (price below cost → guaranteed loss, and no catalog provenance); Medium (no market integration or sale feedback). See [findings-and-fixes.md](findings-and-fixes.md) F1, F7.
