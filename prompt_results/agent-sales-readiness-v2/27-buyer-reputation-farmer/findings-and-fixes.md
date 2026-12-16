# Findings and fixes — buyer reputation

Verdict **READY-WITH-GAPS**: standing is real persisted state that prices sales and blocks buyers,
but one published helper is dead, one writer blames the wrong party, and the appeal is deterministic.

## F1 [Medium] Seller shortfall records a buyer default

- **Where:** `src/farmbench/engine/marketing-contracts.ts:1376-1400` (`settleForwardDelivery` /
  shortfall branch) calling `recordDefaultReputation(next, contract.buyer, ...)`.
- **Why:** the comment says it is not a buyer default, but the buyer's score and `defaults` count
  are hit, which lowers the farmer's own future price with that buyer and can band-blacklist them.
- **Fix:** keep the standing hit on a seller-relationship record or skip reputation; reserve
  `recordDefaultReputation` for buyer non-payment.
- **Evidence:** source-verified.

## F2 [Medium] `counterpartySalePriceCents` has no live caller

- **Where:** `src/farmbench/engine/market-system.ts:1450-1473`.
- **Why:** the same standing math is re-implemented in `sell_spot`
  (`markets-tool-sell-spot.ts:461`) and at the elevator; the documented helper is dead code, so the
  docs and the live path can drift.
- **Fix:** call the helper from both sale paths (or delete it and document the live authority).
- **Evidence:** source-verified (grep finds only the definition).

## F3 [Medium] Deferred-pay buyer-default branch is gated by an unwritten marker

- **Where:** `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` reading
  `buyerDefaultKey` (`marketing-contracts.ts:151`, `:857`).
- **Why:** no ordinary public workflow writes that application marker, so the haircut/blacklist
  cascade is unreachable from a normal deferred-pay contract.
- **Fix:** write the marker on non-payment (or derive default from receivable age).
- **Evidence:** source-verified.

## F4 [Low] Appeal review draw is decorative

- **Where:** `src/farmbench/tools/registry/market-channels.ts:334-337` (`const granted = true;` with
  an unused seeded `draw`).
- **Why:** `reviewDraw` is echoed but never decides the outcome; the tool description implies a review.
- **Fix:** derive `granted` from the seeded draw and evidence strength, or drop the draw.
- **Evidence:** source-verified.

## F5 [Low] Band-caused blacklist has no recovery path

- **Where:** `src/farmbench/engine/buyer-standing.ts:188-235`; appeal guard
  `market-channels.ts:287-295`.
- **Why:** a score below 15 blacklists the buyer, but the appeal tool only accepts listed buyers.
- **Fix:** allow appeals for `cause: 'band'` or add a good-sale score recovery.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `COUNTERPARTY` scores are persisted 0..100 state, bounded and banded.
- **source-verified** `reputationPriceMultiplier` reaches the settled spot quote and the elevator
  price; `reputationTermsMultiplier` reaches elevator, vet, credit and standing.
- **source-verified** A buyer default lowers the score, lists the buyer, and posts a haircut notice;
  listed buyers are blocked at spot, elevator and contract signing.
- **source-verified** `appeal_contract_default` clears the list entry, restores standing and clears
  buyer-default markers after evidence.
