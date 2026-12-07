# Stage 8 — Settlement and evidence

Gate: **Fully functional** for settlement; the fixed-seed year was not
re-probed.

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Item | Value |
|---|---|
| Public tool/action | `sell_spot`, `place_limit_order` (+ Night executor) |
| Handler | `sellSpotLot` (`markets.ts:851-1048`); `settleLimitOrdersNight` (`market-system.ts:1548-1717`) |
| Engine mutation | inventory consumed, ledger posted, buyer standing recorded |
| Scheduler/Night caller | limit fills in Night (`market-system.ts:443`) |
| Persisted state | cash/receivables and inventory |
| Observation/alert | `LIMIT_ORDER_FILLED`, market loss observation |
| Ledger/NAV settlement | balanced postings (`markets.ts:965-1003`; `market-system.ts:1060-1102`) |
| Source symbol | `src/farmbench/engine/markets.ts#sellSpotLot` |
| Evidence | source-verified (arithmetic); settlement amounts not re-probed |

## Trace

The seasonal quote is not cosmetic: `sell_spot` and Night limit fills both
settle at `pricesCents`, which carries the seasonal factor, and post a balanced
cash/crop-sales ledger entry. `recordBuyerSale` updates buyer standing
(`markets-tool-sell-spot.ts:745-749`). Source-derived arithmetic proves the
pulse changes the quote; the actual cash for seed 42 was not measured because
the harness was not run.
