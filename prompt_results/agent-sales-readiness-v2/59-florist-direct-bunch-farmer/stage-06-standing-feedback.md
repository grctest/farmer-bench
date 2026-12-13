# Stage 6 - Standing feedback: is the outcome derived from state?

## Probe

Command (not run in this source-only batch): seed 1, record a delivery miss for `florist_direct` (or leave a past-due delivery booking), then sell and diff standing. No observed delta is claimed.

## Source inspected

- `directDeliveryOutcome(state, channelId, deliveredQuantity)` (`direct-channels.ts:167-196`) reads the persisted `delivery_miss:<channelId>` funds marker and past-due `scheduled` delivery rows for the channel; caller flags do not enter.
- `directStandingDelta(fulfilled, onTime)`: -8 unfulfilled, +2 on time, -2 late (`:147-153`).
- Applied and persisted to `marketSalePaths.counterpartyStanding[channelId]` (`market-channels.ts:1088-1114`, `:1289-1315`), then `recordBuyerSale` (`:1117`, `:1320`).
- Next premium: `getBuyerStanding` blends reputation with `marketSalePaths.counterpartyStanding` (`engine/buyer-standing.ts:110-150`), so the updated standing is read by the next `directSalePriceCents`.
- Miss writers: `market-system.ts:1060-1100` writes `delivery_miss:<buyer>` and `deliveryWindowStandingDelta` for missed scheduled deliveries; `delivery_slots` feed logistics bookings (`tools/registry/logistics.ts:249-260`, `:669-680`).

## Assessment

Works: the outcome is rebuilt from persisted markers/bookings and feeds the next premium. No caller flag can manufacture an on-time delivery. No finding.

Runtime: not re-probed.
