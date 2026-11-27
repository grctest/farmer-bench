# Stage 6 — Standing feedback

Standing must be rebuilt from recorded misses and bookings so a caller flag cannot manufacture an on-time delivery and the next premium. This stage now works in source — a material improvement over the v2 audit.

## What works

- `directDeliveryOutcome(state, channelId, deliveredQuantity)` (`direct-channels.ts:99-128`) returns `fulfilled:false` for non-positive quantity (`:104-106`), late-but-fulfilled when `funds['delivery_miss:<channelId>'] > 0` (`:107-111`), late with `daysLate` computed from past-due `kind:'delivery'` bookings matched by `productId === channelId` (`:112-126`), and on-time only when neither signal exists (`:127`).
- The miss marker is written by the live nightly `applyDeliveryWindowMisses` (`market-system.ts:736-800`): it docks `counterpartyStanding` by `deliveryWindowStandingDelta(daysLate)` (`:767-768`, `direct-channels.ts:131-137`), increments `funds['delivery_miss:<buyer>']` and posts an 8¢/unit cash penalty (`:776-800`).
- `sell_direct` calls `directDeliveryOutcome` at `market-channels.ts:556-560` and passes its two derived booleans to `directStandingDelta` at `:680-684` (livestock) and `:831-834` (ordinary), then clamps with `clampStanding` (`direct-channels.ts:140-142`) and persists `nextStanding` in `counterpartyStanding` (`market-channels.ts:699-703,850-854`).
- The persisted standing is read by the next sale through `getBuyerStanding` (`buyer-standing.ts:80-125`, blend at `:89-98`) and applied at `market-channels.ts:760-764,774`. `recordBuyerSale` (`:858`, `buyer-standing.ts:138-144`) also moves reputation.
- Caller-supplied `fulfilled`/`onTime`/`deliveredOnTime` flags are never read by the handler; the v2 defect (`directStandingDelta(true,true)` unconditionally) is **fixed**.

## What is broken or missing for an AI agent

- The miss marker is keyed by the nightly buyer id (`item.rankedBuyerId ?? item.productId ?? 'elevator'`, `market-system.ts:771,786`) while `directDeliveryOutcome` reads `channelId` (`direct-channels.ts:108`). A booking keyed by a ranked buyer rather than the channel id will not be seen by the direct outcome helper, so the two standing paths can diverge (F-07).
- No tool publishes a per-channel standing-delta preview or the miss marker; `get_market_standing` (`market-channels.ts:266-285`) publishes the score and `directSales` but not the derived `deliveryOutcome`.
- There is no florist channel, so no standing can be earned or lost on a bunch delivery (F-01). `counterpartyStanding` is also shared with `appeal_contract_default` (`market-channels.ts:180-183`), so a forward default can move a direct buyer's standing even though this persona signs no forwards.

## How to fix

1. Make `directDeliveryOutcome` read the same key as `applyDeliveryWindowMisses` (`buyerStandingKey`/`rankedBuyerId`) so the miss marker and booking lookup agree.
2. Publish `deliveryOutcome`, `daysLate` and the miss marker in `get_market_standing` with an enabling tool.
3. Add the florist channel so the feedback loop has a real buyer id, and namespace direct standing away from forward-buyer standing.

## Evidence

- `src/farmbench/engine/direct-channels.ts:99-142`; `engine/market-system.ts:736-800`; `tools/registry/market-channels.ts:556-560,680-684,699-703,831-854`; `engine/buyer-standing.ts:80-144`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'direct_csa', crop: 'pumpkin', quantity: 10, onTime: false })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: standing moves by `+2` only, because the caller `onTime:false` is ignored and no miss marker exists. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
