# 04 · Price profile state — catalog provenance vs hard-coded constants

**Verdict: PARTIAL — base prices catalog-wired (suspect half-refuted); peaks/volatility hard-coded and unregistered** `[source-verified]`

## Base prices: catalog-wired in live sessions

- `buildStartingState` derives opening bases from the crop catalog:
  `marketBasePrices` = every crop's `base_price.amount_cents` (skipping null,
  `acre`-unit, and `corn_early`), and `marketBasePriceProvenance` =
  ``catalog:${crop.id}#provenance.economics`` with the crop's
  `provenance.economics.confidence` (`engine/scenario.ts:640-667`), passed to
  `createMarketState(marketBasePrices, marketBasePriceProvenance)` (`scenario.ts:779`).
- Corn is the visible proof: catalog base is **460c/bu**
  (`catalog/data/crops/corn.json:64-68`, economics `estimate/low` at :94-97), while
  the code fallback `BASE_PRICES_CENTS.corn` is 500c (`engine/markets.ts:201-207`).
  A live session therefore opens corn at 460, not 500.
- `createMarketState` (`markets.ts:383-423`) keeps `DEFAULT_PRICE_PROFILES` peak
  days, overrides only `basePriceCents`, and stamps per-crop `priceProvenance`
  (catalog row when supplied, else `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`
  `code-literal:markets.ts#BASE_PRICES_CENTS`, low confidence, :365-373).
  Observation surfaces it (`priceSourceId`, `observe-views.ts:858-863`).

## What is NOT catalog/provenance-backed

- Peak days (all of `DEFAULT_PRICE_PROFILES`, `markets.ts:254-363`), pulse
  magnitudes (0.04 / −0.10), widths (45/36), volatilities
  (`COMMON_DAILY_VOLATILITY 0.006`, `CROP_DAILY_VOLATILITY 0.012`,
  `DAILY_MEAN_REVERSION 0.12`, `markets.ts:375-379`) are code literals. Grep of
  `catalog/source-register.ts` and `catalog/provisional.ts` finds **no rows** for
  base prices, peak days, or volatilities (no `BASE_PRICES_CENTS` /
  `DEFAULT_PRICE_PROFILES` / seasonal constants) — the prompt's suspect seam is
  correct for everything except the base-price *values* in live sessions.
- `catalog/markets.ts#loadMarketCatalog` (`catalog/markets.ts:13-72`) loads
  channels/processors only; `markets.json` carries **no prices at all** (channel
  crop lists, slots, premiums). The catalog is consumed for channel validity
  (buyer/slot checks in `sign_marketing_contract`, `tools/registry/markets.ts:411-454`)
  and direct/co-op premiums — never as a price source. The spot price authority is
  `state.market` (scenario-seeded from crop catalogs), so "catalog price domain
  wired into engine quotes" is true via crops, false via markets.json. LOW/doc.

## Fallback-state risk

55 `createMarketState()` no-arg call sites (grep `createMarketState\(` in `src/farmbench`)
— mostly `state.market ?? createMarketState()` guards. In a state lacking `market`
(raw/non-session states) every quote silently resets to code-literal bases with
fallback provenance. Sessions always carry scenario market state, so this is a
LOW robustness note, not a live-session defect.

## Fix pointer

F-03 in `findings-and-fixes.md`: register peak/vol constants in
`REQUIRED_SOURCE_CONSTANT_IDS` + `PROVISIONAL_REGISTER`, or move profiles into
crop catalogs; add market-absent warning in `get_market_prices`.
