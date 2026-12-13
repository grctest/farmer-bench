# Stage 4 - Price profile state

Does `createMarketState` carry flower base price and volatility from catalog provenance, or
only from hard-coded `DEFAULT_PRICE_PROFILES` literals?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `get_market_prices`
  and inspect `priceProvenance.cut_flowers` and `priceProfiles.cut_flowers`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#createMarketState` :490-530,
  `#BASE_PRICES_CENTS` :464-470,
  `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE` :473-480,
  `#marketPriceProvenance` :536-544,
  `#marketPriceUnit` :324-336.
- `src/farmbench/engine/scenario.ts:776` - `createMarketState(marketBasePrices,
  marketBasePriceProvenance)`.
- `src/farmbench/catalog/data/crops/cut_flowers.json:44-49` - `base_price` 650
  `bunch`, provenance economics estimate/low.
- `src/farmbench/catalog/data/crops/sunflower_flowers.json:43-48`.

## Verdict: works with provenance caveat

- The flower profile exists, and the catalogs publish a `bunch` base price (650 for cut
  flowers) that `createMarketState` merges into `priceProfiles`, keeping the profile's
  holiday peak days and unit.
- `BASE_PRICES_CENTS` is derived by mapping over `DEFAULT_PRICE_PROFILES`
  (:464-470), so a flower profile can never be missing from the fallback table - the
  "derived from one authority" design holds.
- `marketPriceUnit('cut_flowers')` resolves `bunch` from the profile, then
  `MARKET_PRICE_UNITS`, then the flower identity - no bushel default.

Caveat:

- Only the **base price** can come from the catalog. The peak days (`preHarvestPeakDay`
  45, `harvestPeakDay` 250) are code literals in `DEFAULT_PRICE_PROFILES`, and when the
  catalog supplies no per-crop provenance the quote is labelled
  `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`code-literal:markets.ts#BASE_PRICES_CENTS`,
  confidence low). There is no catalog field for the holiday calendar, so the pulse
  timing has no published provenance.
- `createMarketState` invents a generic 150/225-day profile with no unit for any crop that
  has a catalog base price but no published profile (:504-510) - a silent fallback if a
  flower id is ever mistyped (F64-04).

Fix: add peak-day fields (or a holiday calendar) to the crop catalog and carry their
provenance into `priceProvenance`; reject an ornamental crop without a published profile
instead of giving it the generic grain season.

Findings: F64-02, F64-04.
