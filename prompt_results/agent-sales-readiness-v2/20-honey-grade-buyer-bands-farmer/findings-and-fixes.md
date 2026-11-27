# Findings and fixes — honey grade and buyer bands

All findings are **source-verified**; no runtime probe was run.

## F20-01 (Medium) — Capacity is an all-or-nothing rejection
`buyerChannelGate` (`apiary-quality.ts:867-897`) computes `saleableLb`, but `registry-livestock-sales.ts:895-907` refuses the whole sale when `quantity > saleableLb`, posting no cash. **Fix:** settle `saleableLb` and report the remainder.

## F20-02 (Medium) — Persisted `premiumPct` is advisory at sale
`BuyerStanding.premiumPct` (`apiary-quality.ts:414,495-499`) is observed (`observe-views.ts:1013-1015`), while the sale recomputes band premium from the table (`registry-livestock-sales.ts:860-876`) before calling `buyerStandingPriceMultiplier`. **Fix:** read the persisted field with a table fallback, or mark it derived-only.

## F20-03 (Low) — Stale helper name
There is no exported `honeyQualityMultiplier`; the private helper is `registry-livestock-sales.ts:192-210` (called `:511`) and the public grade authority is `market-sale-paths.ts#gradeMultiplier`. **Fix:** correct citations.

## F20-04 (Low) — Effective price hidden
The sale result reports catalog `priceCentsPerUnit` (`registry-livestock-sales.ts:1218`) plus separate multipliers (`:1238-1246`). **Fix:** add `effectiveUnitPriceCents`.

## Accepted / not defects
- `buyerChannelGate` is live (`registry-livestock-sales.ts:877`), not a published-but-uncalled helper.
- `GRADE_MULTIPLIERS` derives from the canonical grade table (`market-sale-paths.ts:305-313`), so honey grade changes payable cash.
- Caller-supplied grade/standing inputs are rejected (`registry-livestock-sales.ts:365-380`).
