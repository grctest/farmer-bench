# Stage 5 - Varroa carryover

## What works (source-verified)

- Mite load grows per tick from `daily_mite_growth x varroaSeasonFactor(day, tMaxC) x MITE_SEASONAL_GAIN`, so it is weather/season-shaped; treatment reduces it with withdrawal holds, and `MITE_HEALTH_DEBIT_THRESHOLD` (0.5) gates health damage.
- Mite load is an explicit input to winter loss (`0.25 * miteShare`), so it compounds overwinter loss.
- Treatment products carry withdrawal windows enforced by `honeyTradeBlocked`/food safety.

## Gaps for an agent

- The mite load's projected contribution to winter loss is not published; the agent sees miteLoad and winter risk separately (Low).
- Treatment efficacy is catalog-driven but not shown as expected mite reduction before buying (Low).

## Verdict

**Functional**: mite pressure really compounds winter loss.
