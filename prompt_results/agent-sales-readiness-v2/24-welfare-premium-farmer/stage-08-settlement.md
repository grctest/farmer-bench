# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer
standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Ledger | cash/receivables, inventory, sales gain/loss | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1343-1376` | source-verified |
| Cash balance | `accountBalanceCents(ledger, 'cash')` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1381-1387` | source-verified |
| Receivable | scheduled processor pickup | `src/farmbench/tools/registry/markets.ts:1757-1759` | source-verified |
| Buyer standing | `recordSaleReputation(..., 'processor', revenue)` | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1377-1397` | source-verified |

## Trace

The welfare-adjusted revenue is posted double-entry to cash or receivables, inventory is relieved
and the gain/loss is booked, and standing is updated by revenue. The mechanic is not cosmetic.

## Verdict

Fully functional. The 365-day seed-1 realised delta is **not re-probed**.
