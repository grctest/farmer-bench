# Stage 3 — Holiday pulse

Intent: `seasonalMarketFactor` must place a flower-specific holiday pulse into the quoted close on documented days (`lat.md/events-markets#Markets and prices`, `lat.md/flowers#Markets and settlement`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `DEFAULT_PRICE_PROFILES` (`engine/markets.ts:247-356`), `seasonalMarketFactor` (`:433-457`), `stepMarketPrices` target (`:520-526`), `marketPrice`/`marketPriceForLot` (`:537-555`).

- The suspected "no ornamental profile" seam is **false**. `cut_flowers.basePriceCents = 650`, `preHarvestPeakDay = 45` (Valentine's), `harvestPeakDay = 250`, `unit: 'bunch'` (`markets.ts:344-349`); `sunflower_flowers.basePriceCents = 900`, `preHarvestPeakDay = 130` (Mother's Day), `harvestPeakDay = 215` (`markets.ts:350-355`).
- `seasonalMarketFactor` turns those into a `1 + 0.04 × exp(−0.5(d/45)²) − 0.10 × exp(−0.5(d/36)²)` multiplier (`:452-456`); `stepMarketPrices` multiplies `basePriceCents × seasonalFactor` into the target close (`:520-526`). The pulse therefore reaches the same `pricesCents` that sale tools read.
- The pulse magnitude is provisional: the profile comment at `:339-343` says "Provisional magnitudes pending a flower buyer quote", and `lat.md/flowers#Catalog identity and units` marks all flower provenance `estimate`/`low`.

**Verdict:** `works` for pulse wiring; `uncalibrated` for magnitude (F-02, Medium).

**Findings:** F-03.
