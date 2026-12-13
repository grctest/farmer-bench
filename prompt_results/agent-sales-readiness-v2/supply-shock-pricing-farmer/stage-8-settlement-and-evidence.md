# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the re-quote landing in cash, receivables, NAV or buyer standing, or is the shock cosmetic?

## Verdict

**Structurally real on the cost side, absent on the sale-value side, and not runtime-proven.** Input shocks change cash (higher prices, delivery refunds), which reaches NAV; no output-commodity shock changes a sale price. No fixed-seed run was executed, so realized amounts are not claimed.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Input price re-quote reaches cash | `input-market.ts:751` -> order ledger | source-verified | Pass |
| Rationing refunds reach cash | `supply-shocks.ts:473-500` (`prepaid_expenses` -> cash) | source-verified | Pass |
| Diesel quote re-quote | `machinery.ts:1504` | source-verified | Pass |
| NAV sees the cash change | `scoring.ts#computeNav` reads cash | source-verified | Pass |
| Sale value re-quoted | No output-commodity shock and no sale quote consults records | source-verified | **Absent - SS-1** |
| Buyer standing moved by a shock | No path | source-verified | No (by design) |
| Not cosmetic on inputs | Real ledger entries, not notices | source-verified | Pass |
| Fixed-seed realized numbers | Requires a dispatcher run | not re-probed | Not verified |

## Trace

The shock system's real economic footprint is on the input side: quotes rise while a shock is active, pending deliveries are cut with cash refunds, and transport delays push scheduled deliveries. Those postings move cash and therefore NAV. The output side has no shock channel at all: the market close, `spotQuoteForLot` and every sale outlet ignore shock records, and the read context explicitly reports `salePriceEffect: 'none'`. An agent can therefore manage input cost around shocks, but cannot sell into a commodity shock because none exists.

## Findings

- **SS-1 (Medium)** - output-commodity shocks absent, so the sale-value edge is not implemented.

See [findings-and-fixes.md](./findings-and-fixes.md).
