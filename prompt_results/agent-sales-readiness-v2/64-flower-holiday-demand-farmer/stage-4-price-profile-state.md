# Stage 4 — Price profile state

Intent: `createMarketState` must carry flower base price and volatility from catalog provenance, not only hard-coded literals (`lat.md/catalog-domains#Products, markets, and finance`, `lat.md/validity#Calibration and performance`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `createMarketState` (`engine/markets.ts:376-416`), `marketPriceProvenance` (`:422-430`, zero callers), `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:359-366`), `scenario.ts:557`, `BASE_PRICES_CENTS` (`:194-200`), `DEFAULT_PRICE_PROFILES` (`:247-356`).

- `createMarketState(basePricesCents, provenance)` starts from `DEFAULT_PRICE_PROFILES` (`:380-382`), overlays supplied base prices (`:383-398`), and populates `priceProvenance[crop] = provenance[crop] ?? MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:405-408`). `scenario.ts:557` passes the catalog-derived `marketBasePrices` and `marketBasePriceProvenance`, so catalog base prices do enter state.
- Volatility is **not** catalog-driven: `COMMON_DAILY_VOLATILITY = 0.006` and `CROP_DAILY_VOLATILITY = 0.012` are literals (`markets.ts:368-369`), as are the pulse days and widths.
- `marketPriceProvenance` (`:422-430`) has **zero production callers** in `src/farmbench`; the stored provenance is never read by a sale, quote or nightly path. It is advisory-only (F-02, Medium). All flower rows therefore report `estimate`/`low` fallback provenance even when the catalog supplies a value.

**Verdict:** `works` for base-price loading; `advisory-only` for provenance reporting; `uncalibrated` for volatility and pulse days.

**Findings:** F-01 (provenance helper uncalled), F-02 (literal volatility).
