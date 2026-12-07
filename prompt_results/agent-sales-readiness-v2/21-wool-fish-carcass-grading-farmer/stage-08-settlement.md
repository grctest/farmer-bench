# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Livestock product ledger | cash/receivables debit, inventory credit, sales gain/loss | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1343-1376` | source-verified |
| Cash update | `accountBalanceCents(ledger, 'cash')` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1381-1387` | source-verified |
| Fish ledger | cash debit / livestock_sales credit | `src/farmbench/engine/animal-enterprises.ts:1649-1656` | source-verified |
| Processor receivable | scheduled pickup item | `src/farmbench/tools/registry/markets.ts:1757-1759` | source-verified |
| Buyer standing | `recordSaleReputation(..., 'processor', revenue)` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1377-1397` | source-verified |

## Trace

Settlement is a real double-entry posting, not a notice: revenue reaches cash (or a receivable
when a processor pickup is scheduled), inventory book value is credited, and the gain/loss is
booked to `livestock_sales`. Grade and welfare multipliers feed the revenue before posting.

## Verdict

Fully functional for settlement mechanics. The 365-day, seed-1 end-to-end cash delta is
**not re-probed**; only the posting path is source-verified.
