# 6. Finance path

**Question:** does `createFinanceSystem` settle the announcement-driven price change into a real cash or receivable effect?

## Verdict

**Partial.** `createFinanceSystem` is the live authority that applies the report step to the market (`advanceMarketRhythmNight` at `finance-system.ts:185`), so the announcement is a real state mutation. It does **not** post cash or a receivable itself: the economics land only when a later sale/contract is settled. The subsequent spot sale does settle cash, ledger, NAV and buyer standing, but the sale price is capped at the stored lot's book value, so a favorable report is not payable above book.

## Chain (source-verified)

| Step | File / symbol | Effect |
|---|---|---|
| Apply report | `src/farmbench/engine/finance-system.ts:185` → `market-rhythm.ts#advanceMarketRhythmNight` | `market.pricesCents` and `market.basePricesCents` multiply by `1 + bps/10_000` for the report's crops |
| Mark inventory | `src/farmbench/engine/scoring.ts:852-856` (`collectRawSums`) | NAV values inventory at `lot.valueCents` (book), not at the market quote; the report does not revalue lots |
| Quote the lot | `src/farmbench/engine/markets.ts:860` (`spotQuoteForLot`) → `market-sale-paths.ts#settledLotPriceCents:645` | `priceCentsPerUnit` = `min(book value/unit, grade-adjusted market quote)` for ordinary crop lots |
| Settle the sale | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:632-700` → `sellSpotLot` | posts the ledger, updates `finance.cashCents`, buyer standing and NAV |
| Harvest book value | `src/farmbench/engine/crop-completion-harvest.ts:1550` | a new lot is booked at `crop.base_price.amount_cents × settledValueFactor − dockage`, not at the live harvest-day quote |

The trace therefore has two distinct facts: the report is a real price effect (not a notice-only helper), and its cash realization is gated by the book-value cap. `lat.md/marketing-channels.md` describes this cap as anti-mint protection; for this lens it is the binding constraint (finding F2).

## Fixed-seed probe (`--seed 1`)

`probe-dispatcher-report-sale.ts` compared a normal session against an identical `disableMarketRhythm` counterfactual, both at day 91 evening with a synthetic 100 bu corn lot:

| Variant | day-90 close (no report) | day-91 post-report quote | effective price | gross proceeds | note |
|---|---|---|---|---|---|
| seed 1, book 460c/bu | 470 | 469 | 460 | 46,000 | quote is above book, cap absorbs the −30 bps report |
| seed 1, book 600c/bu | 470 | 469 | 469 | 46,900 | quote is below book, −100c vs 47,000 quiet |
| seed 4, book 460c/bu (+20 bps) | 464 | 465 | 460 | 46,000 | favorable step clipped at book |

In the report path the sale produced `cashDeltaCents: 45,885` (46,000 gross − 115 friction), `standing: 50 → 51`, `navDeltaCents: -115`, and a balanced ledger. The report itself produced no cash or receivable posting; the 46,000/46,900/46,000 figures are the sale settlement.

## What is broken or missing

- **No MTM revaluation.** Neither Night nor `get_spot_quote` marks a stored lot to the report-shifted market; `get_spot_quote` exposes `marketPriceCentsPerUnit` separately (469) while the payable `priceCentsPerUnit` remains 460.
- **One-sided payoff.** With a real harvested lot booked at base price 460, an adverse report below book passes through in full, while a favorable report above book is clipped. A timing-only farmer is always short the upside (finding F2).
- **No receivable path.** Nothing in the report sequence creates a receivable; only a subsequent sale or contract touches cash/receivables.

## Evidence class

`runtime-probed` (three dispatcher variants: seed 1 book 460/600 and seed 4 book 460) + `source-verified` (finance, scoring, sale settlement, harvest book value).
