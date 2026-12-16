# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the signal layer cosmetic?

## What the source shows

- A limit fill runs `sellSpotLot`, which posts a balanced ledger entry to `cash`
  and `crop_sales` (or `receivables` for deferred sale) and updates
  `finance.cashCents`; `recordBuyerSale` moves elevator standing.
- The bid itself is a read: it never posts. Weight advice is a read: it never
  posts, and the actual livestock outlet prices separately from persisted herd
  state (`livestock-processing.ts#processorDeliveryAcceptance`,
  `#cullSettlementCents`).
- There is no committed `--seed 1` artifact showing a bid/advice-timed sale
  versus a naive sale. The signal path is deterministic but its economic edge is
  unproven by artifact.

## Verdict

**Works, evidence gap.** The executor is real settlement, not cosmetic. What is
missing is evidence that acting on the signals beats not acting, plus a priced
link from weight advice to the livestock outlet (F2).

## Evidence

Source-verified: `engine/market-system.ts#settleLimitOrdersNight`,
`engine/markets.ts#sellSpotLot`, `engine/livestock-processing.ts`.
Committed-artifact: none specific to this lens. Runtime-probed: none.
