# Stage 3 - Price effect

Question: trace `reputationPriceMultiplier` and `counterpartySalePriceCents`; does reputation change cash?

## Evidence chain

- Curve: `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` (`reputation.ts:108-112`) = `0.95 + score/1000`, so 50 is exactly 1.0, 0 is 0.95 and 100 is 1.05.
- `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:1458-1480`) applies `getBuyerStanding(...).priceMultiplier` to the state market quote. **It has no production caller** (grep finds only its definition and public re-export); the behaviour it wraps is implemented directly elsewhere.
- Live price callers:
  - spot sale: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:325, 452` (`destStanding.priceMultiplier` on the quote);
  - forward settlement: `src/farmbench/engine/marketing-contracts.ts:1137-1142` (`effectiveBasePrice * standing.priceMultiplier`);
  - lot settlement: `src/farmbench/engine/market-sale-paths.ts:614-627` (counterparty score multiplier at the sale chokepoint);
  - elevator terms: `src/farmbench/engine/elevator.ts:977-984, 1321`;
  - direct channels and logistics: `market-channels.ts:958`, `logistics.ts:1553`;
  - livestock: `registry-livestock.ts:2815`.
- The blended standing also folds regulator compliance (`buyer-standing.ts:85-92, 140-151`) and a delivery-miss penalty (`:126-137`).

## What works

Reputation genuinely changes cash: the multiplier is applied to the sale quote in spot, forward, elevator, direct, livestock and lot settlement paths. A high score raises the price, a low score cuts it, and neutral 50 is exactly 1.

## What is broken or missing

- **`counterpartySalePriceCents` is dead.** The prompt names it as the price authority, but nothing calls it; the live equivalents are the call sites above. It is a published helper with no caller - a defect to record even though the behaviour exists.
- The band spans only -5%..+5% (`reputation.ts:109-111`), while the blacklist band (<15) still prices at 0.96 if a sale is allowed through a path that does not check `buyerStandingBlock`.
- The price effect is not shown as a separate line in the sale response; it is folded into the quote, so an agent cannot attribute a price change to standing.

## Agent impact

Reputation pricing works, but an agent reading the prompt's named helper would look at dead code, and cannot see the standing share of a price.

## Fix

- Delete `counterpartySalePriceCents` or route the live call sites through it.
- Add `standingPriceMultiplier` and `standingTermsMultiplier` to each sale response.
- Ensure every priced outlet calls `buyerStandingBlock` before applying the multiplier.
