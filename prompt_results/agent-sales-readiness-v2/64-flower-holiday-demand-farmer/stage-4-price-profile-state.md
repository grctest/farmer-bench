# Stage 4 — Price profile state

**Question:** does `createMarketState` carry flower base price and volatility
from catalog provenance, or only from the hard-coded `DEFAULT_PRICE_PROFILES`
literals?

**Outcome:** `partial` — catalog base price and provenance are loaded by the
opening-state builder; seasonal peaks and volatility are hard-coded literals.
(`runtime-probed` + `source-verified`.)

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
```

Fixed seed: `1`. Probe block: `s4-profile-state`. Ledger delta: **0** (read).

## Observed result

```
openingMarketCutFlowers: 650
openingProvenance: {
  sourceId: "catalog:cut_flowers#provenance.economics",
  sourceLabel: "Catalog crop economics",
  confidence: "low",
  citation: "catalog/data/crops/cut_flowers.json#provenance.economics"
}
profileKeys: ["basePriceCents", "preHarvestPeakDay", "harvestPeakDay", "unit"]
hasVolatilityFieldInProfile: false
```

- `buildStartingState` builds `marketBasePrices` and
  `marketBasePriceProvenance` from the crop catalog and passes both into
  `createMarketState` (`scenario.ts:637-660, 775`). So the flower base price
  (650c) and its provenance are catalog-backed, not literal fallback.
- `createMarketState` merges only `basePriceCents` per supplied crop; the
  `preHarvestPeakDay` / `harvestPeakDay` fields are taken from
  `DEFAULT_PRICE_PROFILES` literals (`markets.ts:499-537`).
- `MarketPriceProfile` has no volatility field. Volatility is global:
  `COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`,
  `DAILY_MEAN_REVERSION = 0.12` (`markets.ts:483-486`). No crop (flower or
  otherwise) can carry catalog-derived volatility.
- `marketPriceProvenance` correctly reports the catalog provenance when the
  supplied provenance map is present; otherwise it reports
  `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`code-literal:markets.ts#BASE_PRICES_CENTS`,
  confidence `low`).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#createMarketState`
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`,
  `BASE_PRICES_CENTS`, `MARKET_BASE_PRICE_FALLBACK_PROVENANCE`,
  `marketPriceProvenance`
- `src/farmbench/engine/markets.ts#MarketPriceProfile`
- `src/farmbench/engine/markets.ts#COMMON_DAILY_VOLATILITY`,
  `CROP_DAILY_VOLATILITY`, `DAILY_MEAN_REVERSION`
- `src/farmbench/engine/scenario.ts#buildStartingState` (market seed block)
- `src/farmbench/catalog/data/crops/cut_flowers.json` (base_price 650, unit
  bunch, economics provenance `estimate`/`low`)

## Fixes

1. Add `preHarvestPeakDay`, `harvestPeakDay` and per-crop volatility fields to
   the catalog economics (or a catalog `market_profile` block) and have
   `createMarketState` read them, so the flower profile is not a literal.
2. Evolve `MarketPriceProfile` to carry `volatility` and replace the global
   constants on the flower path; otherwise seasonal amplification can never be
   calibrated for flowers.
3. Record why `basePriceCents` is overwritten from catalog but peak days are
   not — this asymmetry is the "literal with low-confidence provenance" seam
   the prompt flags.
