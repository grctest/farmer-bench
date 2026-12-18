# Stage 5 - Standing

**Question:** does `directStandingDelta` change observable standing and therefore the next
premium?

**Verdict: yes for the written value, with a weak and effectively one-directional loop.**
`directStandingDelta` is called on both branches, the new standing is persisted under the channel
key that `getBuyerStanding` reads, and the next sale prices from it. But a normal direct sale can
only ever earn +2, the -8 "unfulfilled" branch is unreachable through the tool, and the -2 branch
depends on a delivery booking the direct sale never creates.

## The live chain (source-verified + runtime-probed)

1. `deliveryOutcome = directDeliveryOutcome(state, channelId, quantity)`
   (`market-channels.ts:940-944`; `src/farmbench/engine/direct-channels.ts`, lines 162-191).
2. `nextStanding = clampStanding(standing + directStandingDelta(fulfilled, deliveredOnTime))`
   (lines 1092-1098 animal branch, 1307-1313 crop branch; `direct-channels.ts:142-148`).
3. It is written to `extendedSystems.marketSalePaths.counterpartyStanding[channelId]`
   (lines 1113-1117, 1328-1332), and `recordBuyerSale` also moves reputation
   (`src/farmbench/engine/buyer-standing.ts#recordBuyerSale`, lines 243-253).
4. `getBuyerStanding` reads `counterpartyStanding[standingKeyForBuyer(channelId)]` (same id for
   a direct channel), blends it 50/50 with reputation and returns the score
   (`buyer-standing.ts`, lines 153-214), which feeds `directPremiumPct` on the next sale.

**runtime-probed (`_probe-seed1-dispatcher.ts`, seed 1):** standing 50 -> 52 -> 54 -> 56 across
three sales; next-sale price rose 511 -> 1282 (soybean) -> 515 (corn, 460 x 1.1188). The loop is
real.

## What is broken

1. **`directStandingDelta(false, ...)` (-8) is unreachable from `sell_direct`.** The tool
   validates `quantity > 0` before calling `directDeliveryOutcome`, and that helper returns
   `fulfilled: false` only for `deliveredQuantity <= 0` (`direct-channels.ts:167-169`). So every
   direct sale is "fulfilled".
2. **The -2 late branch needs an unrelated booking.** `directDeliveryOutcome` only reports late
   when `programsState.funds['delivery_miss:<channelId>'] > 0` or a past-due `delivery` item names
   the channel (`direct-channels.ts:170-189`). `sell_direct` never creates a delivery booking,
   and `applyDeliveryWindowMisses` (`src/farmbench/engine/market-system.ts`, lines 1023-1117)
   does not write the `delivery_miss` marker - it only lowers `counterpartyStanding` and posts a
   cash penalty. The marker is cleared only by `settle_elevator`
   (`src/farmbench/tools/registry/logistics.ts`, lines 2043-2045), so a direct-channel marker
   would never clear. In practice every ordinary direct sale is on-time +2.
3. **The reported `nextStanding` is not the next blended score.** The sale writes the delivery
   leg, then `recordBuyerSale` moves reputation separately; `getBuyerStanding` averages the two.
   The result echoes `standing`/`nextStanding` from the delivery leg only, so the agent's
   prediction of its next premium is off by the reputation half (about 1 point per sale).
4. **Standing is only observable as a raw map.** `get_market_standing` returns
   `counterpartyStanding` verbatim (`market-channels.ts:439-461`); the blended score, band and
   price multiplier are not published, and `get_market_channels` does not show them either.

## How to fix

- Tie the delivery outcome to the sale: either record a direct delivery booking on the sale day
  and settle it, or drop the miss/day-late branches from `directDeliveryOutcome` and document
  that direct sales are always on-time. Do not leave a -8 branch that no caller can reach.
- If a delivery-miss marker is meant to price a direct buyer, write and clear it on the same
  channel lifecycle (`applyDeliveryWindowMisses` / `sell_direct`), not only in `settle_elevator`.
- Publish the blended standing (`getBuyerStanding`) in `get_market_standing` and on the
  `get_market_channels` row, and return the post-sale blended score from `sell_direct` instead
  of the delivery-leg value.
- Consider a small negative delta for selling into a channel whose certification or buyer
  review is pending, so standing is not monotonically increasing by construction.
