# Stage 3 — Pricing and settlement math (futures)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Entry from engine term structure | `futuresQuoteCents(market, crop, deliveryDay, …)` with seasonal factor and bounded carry | Pass |
| Exit from the same authority | `futuresMarkPriceCents(market, position, yearIndex, day)` | Pass |
| Integer cents | `Math.round` on notional, margin, P&L | Pass |
| Settlement entries | `#futuresSettlementEntries(margin, pnl)`: cash back `max(0, margin + pnl)`, margin credit, loss debit, unpaid loss → `accounts_payable`; balanced in both signs | Pass |
| No caller label | Position entry price and mark are engine values; caller `priceCents` is not read | Pass |

Trace: `src/farmbench/engine/market-system.ts#futuresSettlementEntries`; `src/farmbench/tools/registry/markets.ts#close_position`.

Arithmetic check: loss −1200 with margin 1000 → debits 1200; credits margin 1000 + payable 200. Balanced. Profit +300 with margin 1000 → debit cash 1300; credits margin 1000 + other income 300. Balanced.
