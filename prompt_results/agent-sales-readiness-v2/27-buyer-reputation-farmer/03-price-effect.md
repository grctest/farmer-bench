# Stage 3 — Price effect

Question: trace `reputationPriceMultiplier` and `counterpartySalePriceCents`; does reputation change
cash?

## What works

- **source-verified** `reputationPriceMultiplier` is `0.95 + score/1000` (neutral 50 = 1.0, span
  -5%..+5%) (`src/farmbench/engine/reputation.ts:103-107`).
- **source-verified** It is applied on the live spot path: `sell_spot` computes
  `destQuote = round((rawQuote > 0 ? rawQuote : price) * destStanding.priceMultiplier)`
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:461`), where `destStanding` is
  `getBuyerStanding(state, deliveryDest)`; one standing application only.
- **source-verified** It is also applied at the elevator ticket via
  `elevatorSettlementWithReputation`/`applyReputationTermsToSettlement`
  (`src/farmbench/engine/elevator.ts:1310-1340`) and through
  `src/farmbench/engine/market-sale-paths.ts:631` for the contract fallback quote.
- **source-verified** `getBuyerStanding` folds the reputation score, the delivery standing (average), the regulator compliance factor and the delivery-miss penalty into one `priceMultiplier` (`buyer-standing.ts:160-214`).

## What is broken

- **source-verified** `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:1450`) is
  a published helper with **no live caller** anywhere in `src/` (grep finds only its definition).
  The behavior it documents is implemented independently in `sell_spot`. This is exactly the
  "published helper with no caller" defect shape.

Fix: route `sell_spot` (and the elevator quote) through `counterpartySalePriceCents`, or delete the
helper and document the live authority in `lat.md/marketing-channels.md`.
