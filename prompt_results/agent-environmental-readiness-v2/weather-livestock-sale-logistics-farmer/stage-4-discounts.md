# Stage 4 — Discounts (weather–livestock sale logistics)

## Intent

`lat.md/marketing-channels.md` intends weight/quality discounts driven by heat or rain delay to cut realized cash.

## Verified implementation

- `processorPickupOutcome` returns `penaltyPct = 15` for a welfare refusal and `10 + round(weatherSeverity × 10)` for weather/capacity misses (`livestock-health.ts:350-357`). `source-verified`.
- The tick applies it to the receivable: `reducedAmount = max(0, round(amount × (1 - penaltyPct/100)))` (`livestock.ts:643-646`). `source-verified`.
- Ledger settlement posts the reduced amount (`engine/market-system.ts`), so the discount is cash, not a book note. `source-verified`.

## Verdict

**Works.** Delay cost is graded by weather severity and settled.
