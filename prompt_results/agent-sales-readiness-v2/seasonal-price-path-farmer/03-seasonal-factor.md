# 03 · Seasonal factor — pre-harvest and harvest pulses on documented days

**Verdict: PASS for the quote; PARTIAL economically (see stage 06/F-01)** `[source-verified]`

## Formula

`seasonalMarketFactor(crop, day, profiles)` (`engine/markets.ts:440-464`):
circular day distance to each peak; Gaussian pulses with σ=45d (pre-harvest) and
σ=36d (harvest); factor = `1 + 0.04·prePulse − 0.10·harvestPulse`. This matches the
lat contract: 4% pre-harvest premium, 10% harvest discount
(`lat.md/events-markets.md:15`).

## Documented peak days are the coded peak days

`DEFAULT_PRICE_PROFILES` (`engine/markets.ts:254-363`):

| Crop | Pre-harvest peak | Harvest peak |
|------|------------------|--------------|
| corn, soybean | 150 | 225 |
| wheat (from `winter_wheat`) | 85 | 130 |
| oats, barley | 100 | 145 |
| sorghum, sunflower | 175 | 240 |
| canola | 150 | 215 |
| pumpkin | 220 | 270 |
| dry_bean | 175 | 235 |
| potato | 215 | 270 |
| sugar_beet | 220 | 275 |
| alfalfa | 140 | 152 |
| hay / silage (kg) | 160 / 155 | 210 / 205 |
| cattle / hog | 210 | 210 |
| cut_flowers / sunflower_flowers (per bunch) | 45 / 130 | 250 / 215 |

Crop-id mapping (`corn_early→corn`, `winter_wheat→wheat`) is `marketCrop`
(`markets.ts:665-669`), used by the step, quotes and sales.

## Where the pulses land — and where they don't

- **Land:** `stepMarketPrices` target = `basePriceCents × seasonalMarketFactor`
  (`markets.ts:527-529`); futures term structure re-uses the same factor ratio
  (`futuresQuoteCents`, `markets.ts:585-627`); forward signing prices off live
  `marketPrice` (`engine/marketing-contracts.ts:527-528,544`).
- **Do not land (above book):** spot-family settlement caps payable at lot booked
  value (F-01) — a +4% pulse over catalog base is invisible in cash at those
  outlets. The harvest −10% discount *does* land, because the cap is a `min()`.
- **Asymmetry to note for the persona:** the tradable seasonal edge at spot is
  almost entirely *avoiding* the harvest discount and *catching downside
  recoveries up to book*, not capturing upside pulses. Futures (long into day 150,
  `buy_futures`/`close_position` at engine marks, `tools/registry/markets.ts:959-1061,1092-1139`)
  and forwards signed near the pulse are the outlets where the full factor moves cash.

## Fix pointer

F-01 (book cap) in `findings-and-fixes.md`.
