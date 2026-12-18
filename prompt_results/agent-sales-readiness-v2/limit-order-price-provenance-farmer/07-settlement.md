# Stage 7 — Settlement

Question: if an order fills, does it post real cash or a receivable rather than
only a notice?

Design references: [[finance#Ledger]], [[marketing-channels#Elevator and freight]],
[[scoring#Settlement trust boundaries]],
[[events-markets#Markets and prices]].

## Live-caller chain

Night tick → `settleLimitOrdersNight` (`market-system.ts`, line 556) →
`sellSpotLot` (`src/farmbench/engine/markets.ts`, line 932) →
`postLedgerEntry` (`src/farmbench/engine/ledger.ts`) and
`consumeInventoryQuantity` → `recordBuyerSale`
(`src/farmbench/engine/buyer-standing.ts`, line 243).

## What works

- Cash settlement is a real, balanced ledger posting: `cash` debit /
  `crop_sales` credit for gross revenue, plus a `storage` debit when an
  elevator drying fee applies (`markets.ts`, lines 1055–1093). The fill uses
  settlement account `cash`, not a notice.
- Inventory is consumed with the engine's lot math
  (`consumeInventoryQuantity`, line 1053), and forage provenance is
  reconciled afterwards (lines 1103–1128).
- Buyer standing is recorded for the elevator counterparty
  (`market-system.ts`, line 1811), so the sale is not standing-neutral.
- Refusals happen before settlement and name the enabling tool
  (`limitOrderFillHandling`, lines 1495–1673). The notices are evidence of
  the settlement, not a substitute for it.
- Probe P2 confirms the whole chain: cash `+40,000c`, lot `1000 → 900`,
  `LIMIT_ORDER_FILLED`, order removed.

## What is broken or missing for an AI agent

1. **The fill only reaches `cash`; no receivable path exists for limit orders.**
   That is consistent with a spot sale, but it means a limit order can never
   represent a deferred-payment or contract delivery; the only deferral
   instruments are the forward/HTA/min-price contracts ([[marketing-channels#Forward contracts and collections]]).
   This is a scope limit to document rather than a bug.
2. **The settle price can be far below the market the agent sees.** The
   quote is `min(book value, market-grade quote)` through
   `settledLotPriceCents`; P2 filled at 400c while the market was 460c. The
   fill notice reports the quote, but nothing before the close warns that the
   crossing threshold is being compared against the market price in the
   observation (F04).
3. **Partial fills are not represented** (F08): the remainder of the order is
   not left resting, so the posted cash can be smaller than the order's
   nominal size with no follow-up item.
4. **Notice-cap loss** (F16) can hide the settlement notice even though the
   ledger posting happened.

## How to fix

- Keep the spot-only settlement, but document it in the tool description and
  in [[events-markets#Markets and prices]] as cash-only.
- Align the observation crossing quote with `spotQuoteForLot` (F04).
- Keep a remainder order on partial fill (F08).
